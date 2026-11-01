ALTER TABLE "app"."browser_auth_contexts" DROP CONSTRAINT "ck_browser_auth_contexts_row";--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ALTER COLUMN "digest_key_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ALTER COLUMN "context_digest" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ADD COLUMN "proof_erased_at" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ADD CONSTRAINT "ck_browser_auth_contexts_row" CHECK (("app"."browser_auth_contexts"."expires_at"-"app"."browser_auth_contexts"."created_at"=interval '2592000 seconds' AND (("app"."browser_auth_contexts"."current_session_id" IS NULL)=("app"."browser_auth_contexts"."current_user_id" IS NULL)) AND (("app"."browser_auth_contexts"."proof_erased_at" IS NULL AND "app"."browser_auth_contexts"."digest_key_id" IS NOT NULL AND "app"."browser_auth_contexts"."context_digest" IS NOT NULL) OR ("app"."browser_auth_contexts"."proof_erased_at" IS NOT NULL AND "app"."browser_auth_contexts"."proof_erased_at">="app"."browser_auth_contexts"."created_at" AND "app"."browser_auth_contexts"."digest_key_id" IS NULL AND "app"."browser_auth_contexts"."context_digest" IS NULL AND "app"."browser_auth_contexts"."current_session_id" IS NULL AND "app"."browser_auth_contexts"."current_user_id" IS NULL AND "app"."browser_auth_contexts"."last_operation"='logout' AND "app"."browser_auth_contexts"."last_operation_at" IS NOT NULL AND "app"."browser_auth_contexts"."last_operation_at"="app"."browser_auth_contexts"."proof_erased_at"))));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION app.auth_cleanup_schema_supported()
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
  ) AND NOT EXISTS(SELECT 1 FROM app.__drizzle_migrations WHERE created_at>1793545023000);
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_cleanup_schema_supported() FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_prune_browser_contexts(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE c record; at_time timestamptz; changed integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit<1 OR p_limit>20 THEN RAISE EXCEPTION 'Invalid context expiry bound'; END IF;
  FOR c IN SELECT id,expires_at,proof_erased_at FROM app.browser_auth_contexts b
    WHERE (b.proof_erased_at IS NULL AND b.expires_at<=clock_timestamp())
      OR (b.proof_erased_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM app.sessions s WHERE s.browser_context_id=b.id))
    ORDER BY b.expires_at,b.id LIMIT p_limit FOR UPDATE SKIP LOCKED
  LOOP
    at_time:=date_trunc('milliseconds',clock_timestamp());
    IF c.proof_erased_at IS NULL THEN
      IF c.expires_at>at_time THEN CONTINUE; END IF;
      UPDATE app.browser_auth_contexts SET digest_key_id=NULL,context_digest=NULL,
        current_user_id=NULL,current_session_id=NULL,proof_erased_at=at_time,
        operation_revision=operation_revision+1,last_operation='logout',last_operation_at=at_time,
        updated_at=at_time,revision=revision+1 WHERE id=c.id;
    END IF;
    -- Holding this context row prevents a concurrent FK attachment. No account
    -- lock follows: erasure mutates only already-ineligible context authority.
    DELETE FROM app.browser_auth_contexts b WHERE b.id=c.id AND b.proof_erased_at IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM app.sessions s WHERE s.browser_context_id=b.id);
    changed:=changed+1;
  END LOOP;
  RETURN changed;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_prune_browser_contexts(integer) FROM PUBLIC;
