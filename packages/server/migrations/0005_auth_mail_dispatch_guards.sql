CREATE TABLE "app"."quota_reservations" (
	"id" uuid NOT NULL,
	"resource_state_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"attempt_id" uuid NOT NULL,
	"request_index" integer NOT NULL,
	"units" bigint NOT NULL,
	"reserved_at" timestamp (3) with time zone NOT NULL,
	"counts_until" timestamp (3) with time zone NOT NULL,
	"transmission_deadline" timestamp (3) with time zone NOT NULL,
	"state" text DEFAULT 'spent' NOT NULL,
	"resolved_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_quota_reservations" PRIMARY KEY("id"),
	CONSTRAINT "uq_quota_reservations_request" UNIQUE("resource_state_id","operation_id","attempt_id","request_index"),
	CONSTRAINT "ck_quota_reservations_row" CHECK ("app"."quota_reservations"."units">0 AND "app"."quota_reservations"."counts_until">"app"."quota_reservations"."reserved_at" AND "app"."quota_reservations"."transmission_deadline">="app"."quota_reservations"."reserved_at" AND "app"."quota_reservations"."state" IN ('spent','proven_unused') AND (("app"."quota_reservations"."state"='spent' AND "app"."quota_reservations"."resolved_at" IS NULL) OR ("app"."quota_reservations"."state"='proven_unused' AND "app"."quota_reservations"."resolved_at" IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE "app"."resource_admission_state" (
	"id" uuid NOT NULL,
	"resource_kind" text NOT NULL,
	"resource_key" text NOT NULL,
	"policy_version" text NOT NULL,
	"window_kind" text NOT NULL,
	"window_seconds" integer,
	"window_started_at" timestamp (3) with time zone,
	"window_ends_at" timestamp (3) with time zone,
	"limit_units" bigint,
	"minimum_spacing_ms" integer DEFAULT 0 NOT NULL,
	"next_not_before" timestamp (3) with time zone,
	"control_revision" bigint DEFAULT 1 NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_resource_admission_state" PRIMARY KEY("id"),
	CONSTRAINT "uq_resource_admission_state_resource" UNIQUE("resource_kind","resource_key"),
	CONSTRAINT "ck_resource_admission_state_kind" CHECK ("app"."resource_admission_state"."resource_kind" IN ('acquisition_global','store','provider_account','route','target','locator','renderer','telegram_bot','telegram_chat','smtp')),
	CONSTRAINT "ck_resource_admission_state_key" CHECK (octet_length("app"."resource_admission_state"."resource_key") BETWEEN 1 AND 160 AND octet_length("app"."resource_admission_state"."resource_key")=length("app"."resource_admission_state"."resource_key")),
	CONSTRAINT "ck_resource_admission_state_policy" CHECK (octet_length("app"."resource_admission_state"."policy_version") BETWEEN 1 AND 80 AND octet_length("app"."resource_admission_state"."policy_version")=length("app"."resource_admission_state"."policy_version")),
	CONSTRAINT "ck_resource_admission_state_revision" CHECK ("app"."resource_admission_state"."revision">=1 AND "app"."resource_admission_state"."control_revision">=1),
	CONSTRAINT "ck_resource_admission_state_window" CHECK (("app"."resource_admission_state"."window_kind"='fixed' AND "app"."resource_admission_state"."window_started_at" IS NOT NULL AND "app"."resource_admission_state"."window_ends_at" IS NOT NULL AND "app"."resource_admission_state"."window_ends_at">"app"."resource_admission_state"."window_started_at" AND "app"."resource_admission_state"."limit_units" IS NOT NULL AND "app"."resource_admission_state"."limit_units">0) OR ("app"."resource_admission_state"."window_kind"='rolling' AND "app"."resource_admission_state"."window_seconds" IS NOT NULL AND "app"."resource_admission_state"."window_seconds">0 AND "app"."resource_admission_state"."limit_units" IS NOT NULL AND "app"."resource_admission_state"."limit_units">0) OR ("app"."resource_admission_state"."window_kind"='spacing' AND "app"."resource_admission_state"."minimum_spacing_ms">0 AND "app"."resource_admission_state"."window_seconds" IS NULL AND "app"."resource_admission_state"."window_started_at" IS NULL AND "app"."resource_admission_state"."window_ends_at" IS NULL AND "app"."resource_admission_state"."limit_units" IS NULL)),
	CONSTRAINT "ck_resource_admission_state_spacing" CHECK ("app"."resource_admission_state"."minimum_spacing_ms">=0)
);
--> statement-breakpoint
CREATE TABLE "app"."resource_permits" (
	"resource_state_id" uuid NOT NULL,
	"slot_number" integer NOT NULL,
	"operation_id" uuid,
	"claim_generation" bigint DEFAULT 0 NOT NULL,
	"lease_expires_at" timestamp (3) with time zone,
	"operation_deadline" timestamp (3) with time zone,
	"recovery_not_before" timestamp (3) with time zone,
	CONSTRAINT "pk_resource_permits" PRIMARY KEY("resource_state_id","slot_number"),
	CONSTRAINT "ck_resource_permits_row" CHECK ("app"."resource_permits"."slot_number">0 AND "app"."resource_permits"."claim_generation">=0 AND (("app"."resource_permits"."operation_id" IS NULL AND "app"."resource_permits"."lease_expires_at" IS NULL AND "app"."resource_permits"."operation_deadline" IS NULL AND "app"."resource_permits"."recovery_not_before" IS NULL) OR ("app"."resource_permits"."operation_id" IS NOT NULL AND "app"."resource_permits"."lease_expires_at" IS NOT NULL AND "app"."resource_permits"."operation_deadline" IS NOT NULL AND "app"."resource_permits"."recovery_not_before" IS NOT NULL AND "app"."resource_permits"."recovery_not_before">="app"."resource_permits"."operation_deadline")))
);
--> statement-breakpoint
ALTER TABLE "app"."quota_reservations" ADD CONSTRAINT "fk_quota_reservations_resource" FOREIGN KEY ("resource_state_id") REFERENCES "app"."resource_admission_state"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."resource_permits" ADD CONSTRAINT "fk_resource_permits_resource" FOREIGN KEY ("resource_state_id") REFERENCES "app"."resource_admission_state"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
CREATE INDEX "ix_quota_reservations_window" ON "app"."quota_reservations" USING btree ("resource_state_id","reserved_at","id");--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_claims" ON "app"."account_message_deliveries" USING btree ("lease_expires_at","id") WHERE "app"."account_message_deliveries"."state"='in_progress';--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_uncertain" ON "app"."account_message_deliveries" USING btree ("not_before","id") WHERE "app"."account_message_deliveries"."state"='uncertain';
--> statement-breakpoint
-- Mail workers may lock current authority without gaining account/credential writes
-- or reading code digests/provisional password verifiers.
CREATE FUNCTION app.auth_mail_context(p_delivery uuid)
RETURNS TABLE (
  owner_id uuid, email_address text, account_state text, email_verified_at timestamptz,
  account_revision bigint, security_epoch bigint, pending_expires_at timestamptz,
  effects_enabled boolean, challenge_id uuid, challenge_purpose text,
  challenge_state text, challenge_account_revision bigint, challenge_security_epoch bigint,
  challenge_credential_revision bigint, credential_revision bigint, challenge_expires_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $body$
DECLARE
  v_owner uuid; v_challenge uuid; v_user record; v_proof record; v_credential bigint;
BEGIN
  SELECT d.user_id,d.challenge_id INTO v_owner,v_challenge
    FROM app.account_message_deliveries AS d WHERE d.id=p_delivery;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT u.id,u.email_address,u.status,u.email_verified_at,u.revision,u.security_epoch,
         u.pending_expires_at,u.external_effects_enabled INTO v_user
    FROM app.users AS u WHERE u.id=v_owner FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT c.id,c.purpose,c.state,c.account_revision,c.security_epoch,c.credential_revision,
         c.expires_at INTO v_proof
    FROM app.auth_challenges AS c WHERE c.id=v_challenge AND c.user_id=v_owner FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT p.revision INTO v_credential FROM app.password_credentials AS p WHERE p.user_id=v_owner;
  RETURN QUERY SELECT v_user.id,v_user.email_address,v_user.status,v_user.email_verified_at,
    v_user.revision,v_user.security_epoch,v_user.pending_expires_at,v_user.external_effects_enabled,
    v_proof.id,v_proof.purpose,v_proof.state,v_proof.account_revision,v_proof.security_epoch,
    v_proof.credential_revision,v_credential,v_proof.expires_at;
END;
$body$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_mail_context(uuid) FROM PUBLIC;
--> statement-breakpoint
-- Expiry erases only an already expired delivery's proof material. No caller clock,
-- password installation, account mutation, arbitrary SQL or secret result is allowed.
CREATE FUNCTION app.auth_mail_expire_proof(p_delivery uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $body$
DECLARE v_context record; v_now timestamptz; v_expired uuid;
BEGIN
  SELECT * INTO v_context FROM app.auth_mail_context(p_delivery);
  IF NOT FOUND THEN RETURN false; END IF;
  PERFORM 1 FROM app.account_message_deliveries AS d WHERE d.id=p_delivery FOR UPDATE;
  v_now=clock_timestamp();
  IF v_context.challenge_state<>'issued' OR
    (v_context.challenge_expires_at>v_now AND
     (v_context.account_state<>'pending_verification' OR v_context.pending_expires_at>v_now))
  THEN RETURN false; END IF;
  UPDATE app.auth_challenges AS c SET state='expired',code_key_id=NULL,code_digest=NULL,
    candidate_password_phc=NULL,password_policy_version=NULL,blocklist_version=NULL,
    revision=c.revision+1,updated_at=v_now
    WHERE c.id=v_context.challenge_id AND c.user_id=v_context.owner_id AND c.state='issued'
    RETURNING c.id INTO v_expired;
  IF v_expired IS NULL THEN RETURN false; END IF;
  UPDATE app.account_message_deliveries AS d SET state='expired',terminal_at=v_now,last_reason='proof_expired',
    payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL,
    claim_generation=d.claim_generation+1,claim_owner=NULL,lease_expires_at=NULL,heartbeat_at=NULL,
    revision=d.revision+1,updated_at=v_now
    WHERE d.id=p_delivery AND d.state IN ('pending','deferred','in_progress','uncertain');
  UPDATE app.auth_proof_attempts AS a SET reservation_state='expired',completed_at=v_now
    WHERE a.challenge_id=v_expired AND a.reservation_state IN ('admitted','proof_valid');
  UPDATE app.api_idempotency_records AS r SET state='expired',updated_at=v_now,revision=r.revision+1,
    safe_result=jsonb_set(jsonb_set(r.safe_result,'{reasonCode}','"proof_invalidated"'),'{status}','"expired"')
    WHERE r.user_id=v_context.owner_id AND r.resource_id=v_expired AND r.state='in_progress'
      AND r.operation IN ('verifyEmailWeb','verifyEmailNative','resetPasswordWeb','resetPasswordNative');
  RETURN true;
END;
$body$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_mail_expire_proof(uuid) FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION app.auth_mail_disable_route(p_resource uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $body$
  UPDATE app.resource_admission_state AS r SET enabled=false,
    control_revision=r.control_revision+1,revision=r.revision+1,updated_at=clock_timestamp()
    WHERE r.id=p_resource AND r.resource_kind='smtp' AND r.resource_key='account-mail.primary';
$body$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_mail_disable_route(uuid) FROM PUBLIC;
