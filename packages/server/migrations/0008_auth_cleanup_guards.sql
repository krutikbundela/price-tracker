CREATE INDEX "ix_deletion_requests_due" ON "app"."deletion_requests" USING btree ("requested_at","id") WHERE "app"."deletion_requests"."state"<>'completed';--> statement-breakpoint
CREATE INDEX "ix_deletion_requests_retention" ON "app"."deletion_requests" USING btree ("completed_at","id") WHERE "app"."deletion_requests"."state"='completed';--> statement-breakpoint
CREATE INDEX "ix_users_pending_cleanup" ON "app"."users" USING btree ("pending_expires_at","id") WHERE "app"."users"."status"='pending_verification';
--> statement-breakpoint
-- Keyless, bounded auth maintenance. No caller-selected SQL, keys or active-account erasure.
CREATE FUNCTION app.auth_cleanup_schema_supported()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='app' AND c.relkind IN ('r','p') AND c.relname<>ALL(ARRAY[
      '__drizzle_migrations','outbox_events','users','password_credentials','user_preferences',
      'sessions','session_tokens','session_rotation_replays','browser_auth_contexts','preauth_contexts',
      'auth_challenges','auth_proof_attempts','reauth_grants','auth_attempt_buckets','auth_bucket_aliases',
      'auth_attempt_events','account_message_deliveries','account_message_attempts','api_idempotency_records',
      'audit_events','deletion_requests','crypto_key_versions','crypto_nonce_reservations',
      'key_rotation_controls','resource_admission_state','resource_permits','quota_reservations'
    ]::text[])
  ) AND NOT EXISTS(SELECT 1 FROM app.__drizzle_migrations WHERE created_at>1793540303514);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_cleanup_schema_supported() FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_expire_pending_accounts(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE u record; r uuid; at_time timestamptz; changed integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid maintenance bound'; END IF;
  IF NOT app.auth_cleanup_schema_supported() THEN RETURN 0; END IF;
  FOR u IN SELECT id,revision FROM app.users WHERE status='pending_verification'
    AND pending_expires_at<=clock_timestamp() AND created_at+interval '172800 seconds'<=clock_timestamp()
    ORDER BY pending_expires_at,id LIMIT p_limit FOR UPDATE SKIP LOCKED
  LOOP
    at_time:=date_trunc('milliseconds',clock_timestamp()); r:=gen_random_uuid();
    UPDATE app.users SET status='deletion_requested',external_effects_enabled=false,
      deletion_requested_at=at_time,security_epoch=security_epoch+1,control_revision=control_revision+1,
      revision=revision+1,updated_at=at_time WHERE id=u.id AND status='pending_verification';
    UPDATE app.auth_challenges SET state='cancelled',code_key_id=NULL,code_digest=NULL,
      candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,
      revision=revision+1,updated_at=at_time WHERE user_id=u.id AND state='issued';
    INSERT INTO app.deletion_requests(id,user_id,request_operation_id,requested_at,effects_closed_at,
      cleanup_stage,last_reason,created_at,updated_at)
      VALUES(r,u.id,gen_random_uuid(),at_time,at_time,'requested','pending_account_expired',at_time,at_time);
    INSERT INTO app.outbox_events(id,kind,aggregate_id,deduplication_key,payload,not_before)
      VALUES(gen_random_uuid(),'delete_account',u.id,'delete-account:'||r::text,
      jsonb_build_object('schemaVersion',1,'workKind','delete_account','recordId',r,'revision','1',
      'generation',NULL,'continuationReference',NULL),at_time);
    changed:=changed+1;
  END LOOP;
  RETURN changed;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_expire_pending_accounts(integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_claim_deletions(p_owner uuid,p_limit integer)
RETURNS TABLE(request_id uuid,generation bigint,stage text) LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF p_owner IS NULL OR p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid cleanup claim'; END IF;
  RETURN QUERY WITH due AS MATERIALIZED (
    SELECT d.id FROM app.deletion_requests d WHERE d.state<>'completed'
      AND (d.lease_expires_at IS NULL OR d.lease_expires_at<=clock_timestamp())
      AND (d.state<>'blocked' OR d.updated_at+CASE WHEN d.last_reason='cleanup_module_unavailable'
        THEN interval '60 seconds' ELSE interval '5 seconds' END<=clock_timestamp())
      ORDER BY d.requested_at,d.id LIMIT p_limit FOR UPDATE SKIP LOCKED
  ) UPDATE app.deletion_requests d SET state='processing',claim_generation=d.claim_generation+1,
    claim_owner=p_owner,lease_expires_at=clock_timestamp()+interval '90 seconds',heartbeat_at=clock_timestamp(),
    updated_at=clock_timestamp(),revision=d.revision+1 FROM due WHERE d.id=due.id
    RETURNING d.id,d.claim_generation,d.cleanup_stage;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_claim_deletions(uuid,integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_cleanup_step(p_request uuid,p_owner uuid,p_generation bigint,p_limit integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE hint record; d record; u record; ids uuid[]; contexts uuid[]; at_time timestamptz;
  next_stage text; n integer; remaining boolean; a record;
BEGIN
  IF p_request IS NULL OR p_owner IS NULL OR p_generation IS NULL OR p_generation<1
    OR p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN RAISE EXCEPTION 'Invalid cleanup step'; END IF;
  SELECT user_id,cleanup_stage INTO hint FROM app.deletion_requests WHERE id=p_request;
  IF NOT FOUND THEN RETURN 'stale'; END IF;
  -- Hint only. Acquire the bounded context set before account; never follow it later.
  IF hint.cleanup_stage IN ('requested','contexts') THEN
    SELECT array_agg(c.id ORDER BY c.id) INTO contexts FROM (
      SELECT id FROM app.browser_auth_contexts WHERE current_user_id=hint.user_id
      ORDER BY id LIMIT p_limit FOR UPDATE
    ) c;
  END IF;
  SELECT id,status,external_effects_enabled INTO u FROM app.users WHERE id=hint.user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'stale'; END IF;
  SELECT * INTO d FROM app.deletion_requests WHERE id=p_request FOR UPDATE;
  at_time:=date_trunc('milliseconds',clock_timestamp());
  IF NOT FOUND OR d.user_id<>u.id OR d.claim_owner IS DISTINCT FROM p_owner
    OR d.claim_generation<>p_generation OR d.lease_expires_at<=at_time
    OR d.state='completed' OR d.cleanup_stage<>hint.cleanup_stage THEN RETURN 'stale'; END IF;
  IF u.status NOT IN ('deletion_requested','deleting') OR u.external_effects_enabled
    THEN RAISE EXCEPTION 'Cleanup authority unavailable'; END IF;
  IF NOT app.auth_cleanup_schema_supported() THEN
    UPDATE app.deletion_requests SET state='blocked',last_reason='cleanup_module_unavailable',
      claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,updated_at=at_time,revision=revision+1 WHERE id=d.id;
    RETURN 'blocked';
  END IF;
  UPDATE app.users SET status='deleting',updated_at=at_time,revision=revision+1 WHERE id=u.id AND status='deletion_requested';
  next_stage:=CASE WHEN d.cleanup_stage='requested' THEN 'contexts' ELSE d.cleanup_stage END;
  IF next_stage='contexts' THEN
    UPDATE app.browser_auth_contexts SET current_user_id=NULL,current_session_id=NULL,
      operation_revision=operation_revision+1,last_operation='logout',last_operation_at=at_time,
      updated_at=at_time,revision=revision+1 WHERE id=ANY(COALESCE(contexts,ARRAY[]::uuid[])) AND current_user_id=u.id;
    IF NOT EXISTS(SELECT 1 FROM app.browser_auth_contexts WHERE current_user_id=u.id) THEN next_stage:='mail'; END IF;
  ELSIF next_stage='mail' THEN
    SELECT array_agg(x.id) INTO ids FROM(SELECT id FROM app.account_message_deliveries
      WHERE user_id=u.id ORDER BY id LIMIT p_limit FOR UPDATE) x;
    IF EXISTS(SELECT 1 FROM app.resource_permits WHERE operation_id=ANY(COALESCE(ids,ARRAY[]::uuid[])))
      OR EXISTS(SELECT 1 FROM app.account_message_attempts WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[]))
        AND outcome='authorized' AND send_deadline+interval '5 seconds'>at_time) THEN
      UPDATE app.deletion_requests SET state='blocked',last_reason='awaiting_mail_reconciliation',
        claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,updated_at=at_time,revision=revision+1 WHERE id=d.id;
      RETURN 'blocked';
    END IF;
    -- Preserve bounded, identity-free security facts before erasing raw owned rows.
    FOR a IN SELECT id,delivery_id,outcome FROM app.account_message_attempts
      WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[])) ORDER BY delivery_id,attempt_number
    LOOP
      INSERT INTO app.audit_events(id,actor_kind,actor_reference,action,target_type,target_id,
        reason_code,metadata,retain_until,created_at) VALUES(gen_random_uuid(),'system','auth_cleanup_v1',
        'deletion_mail_outcome','account_message_attempt',a.id,'deletion_reconciliation',
        jsonb_build_object('schemaVersion',1,'reasonCode','deletion_reconciliation','status',
          CASE WHEN a.outcome='authorized' THEN 'uncertain' ELSE a.outcome END,'version','auth_cleanup_v1',
          'reference',d.id,'correlationId',a.delivery_id,'outcome',
          CASE WHEN a.outcome='authorized' THEN 'uncertain' ELSE a.outcome END,
          'diagnosticCodes',jsonb_build_array(),'httpStatus',NULL),at_time+interval '2592000 seconds',at_time);
    END LOOP;
    DELETE FROM app.account_message_attempts WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    DELETE FROM app.account_message_deliveries WHERE id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    DELETE FROM app.outbox_events WHERE kind='account_mail' AND aggregate_id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    IF NOT EXISTS(SELECT 1 FROM app.account_message_deliveries WHERE user_id=u.id) THEN next_stage:='proofs'; END IF;
  ELSIF next_stage='proofs' THEN
    DELETE FROM app.reauth_grants WHERE id IN(SELECT id FROM app.reauth_grants WHERE user_id=u.id ORDER BY id LIMIT p_limit);
    DELETE FROM app.auth_proof_attempts WHERE id IN(SELECT p.id FROM app.auth_proof_attempts p JOIN app.auth_challenges c ON c.id=p.challenge_id WHERE c.user_id=u.id ORDER BY p.id LIMIT p_limit);
    DELETE FROM app.auth_challenges WHERE id IN(SELECT c.id FROM app.auth_challenges c WHERE c.user_id=u.id
      AND NOT EXISTS(SELECT 1 FROM app.auth_proof_attempts p WHERE p.challenge_id=c.id)
      AND NOT EXISTS(SELECT 1 FROM app.auth_challenges older WHERE older.superseded_by_id=c.id)
      ORDER BY c.id LIMIT p_limit);
    DELETE FROM app.api_idempotency_records WHERE id IN(SELECT id FROM app.api_idempotency_records WHERE user_id=u.id
      AND (operation<>'requestAccountDeletion' OR expires_at<=at_time) ORDER BY id LIMIT p_limit);
    DELETE FROM app.password_credentials WHERE user_id=u.id;
    DELETE FROM app.user_preferences WHERE user_id=u.id;
    IF NOT EXISTS(SELECT 1 FROM app.auth_challenges WHERE user_id=u.id)
      AND NOT EXISTS(SELECT 1 FROM app.reauth_grants WHERE user_id=u.id)
      AND NOT EXISTS(SELECT 1 FROM app.api_idempotency_records WHERE user_id=u.id AND operation<>'requestAccountDeletion')
      THEN next_stage:='families'; END IF;
  ELSIF next_stage='families' THEN
    DELETE FROM app.session_rotation_replays WHERE id IN(SELECT id FROM app.session_rotation_replays WHERE user_id=u.id ORDER BY id LIMIT p_limit);
    DELETE FROM app.session_tokens WHERE id IN(SELECT t.id FROM app.session_tokens t WHERE t.user_id=u.id
      AND NOT EXISTS(SELECT 1 FROM app.session_rotation_replays r WHERE r.old_renewal_token_id=t.id
        OR r.replacement_access_token_id=t.id OR r.replacement_renewal_token_id=t.id) ORDER BY t.id LIMIT p_limit);
    DELETE FROM app.sessions WHERE id IN(SELECT s.id FROM app.sessions s WHERE s.user_id=u.id
      AND NOT EXISTS(SELECT 1 FROM app.session_tokens t WHERE t.session_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM app.session_rotation_replays r WHERE r.session_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM app.reauth_grants g WHERE g.session_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM app.browser_auth_contexts c WHERE c.current_session_id=s.id)
      ORDER BY s.id LIMIT p_limit);
    IF NOT EXISTS(SELECT 1 FROM app.sessions WHERE user_id=u.id) THEN next_stage:='verify'; END IF;
  ELSIF next_stage='verify' THEN
    remaining:=EXISTS(SELECT 1 FROM app.password_credentials WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.user_preferences WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.sessions WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.session_tokens WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.session_rotation_replays WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.reauth_grants WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.auth_challenges WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.account_message_deliveries WHERE user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.browser_auth_contexts WHERE current_user_id=u.id)
      OR EXISTS(SELECT 1 FROM app.api_idempotency_records WHERE user_id=u.id AND operation<>'requestAccountDeletion');
    IF remaining THEN RAISE EXCEPTION 'Private purge verification failed'; END IF;
    DELETE FROM app.audit_events WHERE (actor_user_id=u.id OR subject_user_id=u.id) AND action<>'account_deletion_requested';
    UPDATE app.audit_events SET actor_user_id=NULL,subject_user_id=NULL,actor_reference='auth_cleanup_v1',
      reason_code='deletion_reconciliation' WHERE actor_user_id=u.id OR subject_user_id=u.id;
    DELETE FROM app.outbox_events WHERE kind='delete_account' AND aggregate_id=u.id;
    UPDATE app.users SET email_address=NULL,canonical_email=NULL,display_name=NULL,pending_expires_at=NULL,
      status='deleted',email_verified_at=NULL,deleted_at=at_time,external_effects_enabled=false,updated_at=at_time,revision=revision+1 WHERE id=u.id;
    UPDATE app.deletion_requests SET state='completed',cleanup_stage='completed',last_reason=NULL,
      private_purge_verified_at=at_time,destination_release_verified_at=at_time,email_release_verified_at=at_time,
      completed_at=at_time,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,updated_at=at_time,revision=revision+1 WHERE id=d.id;
    IF d.lease_expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'Expired cleanup claim'; END IF;
    RETURN 'completed';
  ELSE RAISE EXCEPTION 'Unknown cleanup stage';
  END IF;
  IF d.lease_expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'Expired cleanup claim'; END IF;
  UPDATE app.deletion_requests SET cleanup_stage=next_stage,last_reason=NULL,
    heartbeat_at=at_time,lease_expires_at=at_time+interval '90 seconds',updated_at=at_time,revision=revision+1 WHERE id=d.id;
  RETURN next_stage;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_cleanup_step(uuid,uuid,bigint,integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_prune_expired_metadata(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE at_time timestamptz:=clock_timestamp(); erased integer:=0; n integer; b record; aliases integer; locked integer;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN RAISE EXCEPTION 'Invalid expiry bound'; END IF;
  DELETE FROM app.reauth_grants WHERE id IN(SELECT id FROM app.reauth_grants
    WHERE expires_at<=at_time OR consumed_at IS NOT NULL OR invalidated_at IS NOT NULL
    ORDER BY expires_at,id LIMIT p_limit);
  GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
  DELETE FROM app.preauth_contexts WHERE id IN(SELECT id FROM app.preauth_contexts
    WHERE expires_at<=at_time OR consumed_at IS NOT NULL ORDER BY expires_at,id LIMIT p_limit);
  GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
  DELETE FROM app.api_idempotency_records WHERE id IN(SELECT id FROM app.api_idempotency_records
    WHERE expires_at<=at_time ORDER BY expires_at,id LIMIT p_limit);
  GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
  DELETE FROM app.audit_events WHERE id IN(SELECT id FROM app.audit_events
    WHERE retain_until<=at_time ORDER BY retain_until,id LIMIT p_limit);
  GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
  -- Expired short windows still supply flow-only admission references for600s.
  DELETE FROM app.auth_attempt_events WHERE id IN(SELECT id FROM app.auth_attempt_events
    WHERE expires_at<=at_time AND admitted_at+interval '600 seconds'<=at_time
    ORDER BY expires_at,id LIMIT p_limit);
  GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
  -- Nonblocking collection only. Never wait in reverse on an admission's locks.
  FOR b IN SELECT id FROM app.auth_attempt_buckets WHERE
    last_activity_at+make_interval(secs=>greatest(window_seconds,600))<=at_time
    AND (blocked_until IS NULL OR blocked_until<=at_time)
    AND NOT EXISTS(SELECT 1 FROM app.auth_attempt_events e WHERE e.bucket_id=auth_attempt_buckets.id)
    ORDER BY id LIMIT p_limit FOR UPDATE SKIP LOCKED
  LOOP
    SELECT count(*) INTO aliases FROM app.auth_bucket_aliases WHERE bucket_id=b.id;
    SELECT count(*) INTO locked FROM(SELECT bucket_id FROM app.auth_bucket_aliases WHERE bucket_id=b.id
      ORDER BY policy_key,scope_kind,key_id,fingerprint LIMIT 64 FOR UPDATE SKIP LOCKED) x;
    IF aliases=locked AND aliases<=64 AND NOT EXISTS(SELECT 1 FROM app.auth_attempt_events WHERE bucket_id=b.id) THEN
      DELETE FROM app.auth_bucket_aliases WHERE bucket_id=b.id;
      DELETE FROM app.auth_attempt_buckets WHERE id=b.id;
      GET DIAGNOSTICS n=ROW_COUNT; erased:=erased+n;
    END IF;
  END LOOP;
  RETURN erased;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_prune_expired_metadata(integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_prune_deletion_tombstones(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE hint record; d record; u record; at_time timestamptz; erased integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid tombstone bound'; END IF;
  IF NOT app.auth_cleanup_schema_supported() THEN RETURN 0; END IF;
  FOR hint IN SELECT id,user_id FROM app.deletion_requests WHERE state='completed'
    AND completed_at+interval '2592000 seconds'<=clock_timestamp()
    AND requested_at+interval '86400 seconds'<=clock_timestamp()
    ORDER BY completed_at,id LIMIT p_limit
  LOOP
    SELECT id,status,email_address,canonical_email,display_name,external_effects_enabled INTO u
      FROM app.users WHERE id=hint.user_id FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN CONTINUE; END IF;
    SELECT * INTO d FROM app.deletion_requests WHERE id=hint.id FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN CONTINUE; END IF;
    at_time:=clock_timestamp();
    IF d.state<>'completed' OR d.completed_at+interval '2592000 seconds'>at_time
      OR d.requested_at+interval '86400 seconds'>at_time OR u.status<>'deleted'
      OR u.email_address IS NOT NULL OR u.canonical_email IS NOT NULL OR u.display_name IS NOT NULL
      OR u.external_effects_enabled THEN CONTINUE; END IF;
    IF EXISTS(SELECT 1 FROM app.api_idempotency_records WHERE user_id=u.id AND expires_at>at_time)
      THEN CONTINUE; END IF;
    DELETE FROM app.api_idempotency_records WHERE user_id=u.id AND expires_at<=at_time;
    DELETE FROM app.deletion_requests WHERE id=d.id;
    -- RESTRICT remains the final guard against an omitted current dependency.
    DELETE FROM app.users WHERE id=u.id;
    erased:=erased+1;
  END LOOP;
  RETURN erased;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_prune_deletion_tombstones(integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_prune_expired_proofs(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE hint record; c record; ids uuid[]; at_time timestamptz; a record; erased integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid proof expiry bound'; END IF;
  FOR hint IN SELECT id,user_id FROM app.auth_challenges WHERE expires_at<=clock_timestamp()
    ORDER BY expires_at,id LIMIT p_limit
  LOOP
    IF hint.user_id IS NOT NULL THEN
      PERFORM id FROM app.users WHERE id=hint.user_id FOR UPDATE;
      IF NOT FOUND THEN CONTINUE; END IF;
    END IF;
    SELECT id,user_id,expires_at,state INTO c FROM app.auth_challenges WHERE id=hint.id FOR UPDATE;
    IF NOT FOUND THEN CONTINUE; END IF;
    at_time:=date_trunc('milliseconds',clock_timestamp());
    IF c.expires_at>at_time THEN CONTINUE; END IF;
    -- Erase proof/verifier material even if a saved provider attempt is settling.
    UPDATE app.auth_challenges SET state=CASE WHEN state='issued' THEN 'expired' ELSE state END,
      code_key_id=NULL,code_digest=NULL,candidate_password_phc=NULL,password_policy_version=NULL,
      blocklist_version=NULL,updated_at=at_time,revision=revision+1 WHERE id=c.id;
    SELECT array_agg(x.id) INTO ids FROM(SELECT id FROM app.account_message_deliveries
      WHERE challenge_id=c.id ORDER BY id LIMIT 20 FOR UPDATE) x;
    UPDATE app.account_message_deliveries SET payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,
      payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,updated_at=at_time,revision=revision+1
      WHERE id=ANY(COALESCE(ids,ARRAY[]::uuid[])) AND payload_ciphertext IS NOT NULL;
    IF EXISTS(SELECT 1 FROM app.resource_permits WHERE operation_id=ANY(COALESCE(ids,ARRAY[]::uuid[])))
      OR EXISTS(SELECT 1 FROM app.account_message_attempts WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[]))
        AND outcome='authorized' AND send_deadline+interval '5 seconds'>at_time) THEN CONTINUE; END IF;
    FOR a IN SELECT id,delivery_id,outcome FROM app.account_message_attempts
      WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[])) ORDER BY delivery_id,attempt_number
    LOOP
      INSERT INTO app.audit_events(id,actor_kind,actor_reference,action,target_type,target_id,reason_code,
        metadata,retain_until,created_at) VALUES(gen_random_uuid(),'system','auth_expiry_v1','account_mail_outcome',
        'account_message_attempt',a.id,'proof_expired',jsonb_build_object('schemaVersion',1,'reasonCode','proof_expired',
        'status',CASE WHEN a.outcome='authorized' THEN 'uncertain' ELSE a.outcome END,'version','auth_expiry_v1',
        'reference',c.id,'correlationId',a.delivery_id,'outcome',CASE WHEN a.outcome='authorized' THEN 'uncertain' ELSE a.outcome END,
        'diagnosticCodes',jsonb_build_array(),'httpStatus',NULL),at_time+interval '2592000 seconds',at_time);
    END LOOP;
    DELETE FROM app.account_message_attempts WHERE delivery_id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    DELETE FROM app.account_message_deliveries WHERE id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    DELETE FROM app.outbox_events WHERE kind='account_mail' AND aggregate_id=ANY(COALESCE(ids,ARRAY[]::uuid[]));
    DELETE FROM app.auth_proof_attempts WHERE challenge_id=c.id;
    IF NOT EXISTS(SELECT 1 FROM app.account_message_deliveries WHERE challenge_id=c.id)
      AND NOT EXISTS(SELECT 1 FROM app.auth_challenges WHERE superseded_by_id=c.id) THEN
      DELETE FROM app.auth_challenges WHERE id=c.id;
      erased:=erased+1;
    END IF;
  END LOOP;
  RETURN erased;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_prune_expired_proofs(integer) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_prune_expired_families(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE hint record; s record; at_time timestamptz; erased integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid family expiry bound'; END IF;
  FOR hint IN SELECT id,user_id,browser_context_id FROM app.sessions
    WHERE absolute_expires_at<=clock_timestamp() ORDER BY absolute_expires_at,id LIMIT p_limit
  LOOP
    -- This is the original absolute lifetime, never idle/revocation time. Keep
    -- meaningful renewal-reuse evidence until that original boundary.
    IF hint.browser_context_id IS NOT NULL THEN
      PERFORM id FROM app.browser_auth_contexts WHERE id=hint.browser_context_id FOR UPDATE SKIP LOCKED;
      IF NOT FOUND THEN CONTINUE; END IF;
    END IF;
    PERFORM id FROM app.users WHERE id=hint.user_id FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN CONTINUE; END IF;
    SELECT id,user_id,browser_context_id,absolute_expires_at INTO s FROM app.sessions WHERE id=hint.id FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN CONTINUE; END IF;
    at_time:=clock_timestamp();
    IF s.user_id<>hint.user_id OR s.browser_context_id IS DISTINCT FROM hint.browser_context_id
      OR s.absolute_expires_at>at_time THEN CONTINUE; END IF;
    UPDATE app.browser_auth_contexts SET current_user_id=NULL,current_session_id=NULL,
      operation_revision=operation_revision+1,last_operation='logout',last_operation_at=at_time,
      updated_at=at_time,revision=revision+1
      WHERE id=hint.browser_context_id AND current_session_id=s.id AND current_user_id=s.user_id;
    DELETE FROM app.reauth_grants WHERE id IN(SELECT id FROM app.reauth_grants WHERE session_id=s.id ORDER BY id LIMIT 100);
    DELETE FROM app.session_rotation_replays WHERE id IN(SELECT id FROM app.session_rotation_replays WHERE session_id=s.id ORDER BY id LIMIT 100);
    DELETE FROM app.session_tokens WHERE id IN(SELECT t.id FROM app.session_tokens t WHERE t.session_id=s.id
      AND NOT EXISTS(SELECT 1 FROM app.session_rotation_replays r WHERE r.old_renewal_token_id=t.id
        OR r.replacement_access_token_id=t.id OR r.replacement_renewal_token_id=t.id) ORDER BY t.id LIMIT 100);
    IF NOT EXISTS(SELECT 1 FROM app.session_tokens WHERE session_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM app.session_rotation_replays WHERE session_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM app.reauth_grants WHERE session_id=s.id) THEN
      DELETE FROM app.sessions WHERE id=s.id;
      erased:=erased+1;
    END IF;
  END LOOP;
  RETURN erased;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_prune_expired_families(integer) FROM PUBLIC;
