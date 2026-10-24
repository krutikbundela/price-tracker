CREATE TABLE "app"."account_message_attempts" (
	"id" uuid NOT NULL,
	"delivery_id" uuid NOT NULL,
	"attempt_number" smallint NOT NULL,
	"claim_generation" bigint NOT NULL,
	"authorized_at" timestamp (3) with time zone NOT NULL,
	"start_deadline" timestamp (3) with time zone NOT NULL,
	"send_deadline" timestamp (3) with time zone NOT NULL,
	"started_at" timestamp (3) with time zone,
	"finished_at" timestamp (3) with time zone,
	"outcome" text NOT NULL,
	"provider_message_id" text,
	"retry_not_before" timestamp (3) with time zone,
	"reason_code" text,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_account_message_attempts" PRIMARY KEY("id"),
	CONSTRAINT "uq_account_message_attempts_number" UNIQUE("delivery_id","attempt_number"),
	CONSTRAINT "uq_account_message_attempts_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_account_message_attempts_claim_generation" CHECK ("app"."account_message_attempts"."claim_generation">=0),
	CONSTRAINT "ck_account_message_attempts_outcome" CHECK ("app"."account_message_attempts"."outcome" IN ('authorized','provider_accepted','definite_non_submission','temporary_rejection','permanent_rejection','uncertain')),
	CONSTRAINT "ck_account_message_attempts_provider_message_id" CHECK ("app"."account_message_attempts"."provider_message_id" IS NULL OR (octet_length("app"."account_message_attempts"."provider_message_id")<=256 AND octet_length("app"."account_message_attempts"."provider_message_id")=length("app"."account_message_attempts"."provider_message_id"))),
	CONSTRAINT "ck_account_message_attempts_reason_code" CHECK ("app"."account_message_attempts"."reason_code" IS NULL OR (octet_length("app"."account_message_attempts"."reason_code")<=80 AND octet_length("app"."account_message_attempts"."reason_code")=length("app"."account_message_attempts"."reason_code"))),
	CONSTRAINT "ck_account_message_attempts_row" CHECK (("app"."account_message_attempts"."attempt_number" BETWEEN 1 AND 3 AND "app"."account_message_attempts"."start_deadline">="app"."account_message_attempts"."authorized_at" AND "app"."account_message_attempts"."start_deadline"-"app"."account_message_attempts"."authorized_at"<=interval '2 seconds' AND "app"."account_message_attempts"."send_deadline">="app"."account_message_attempts"."start_deadline" AND "app"."account_message_attempts"."send_deadline"-"app"."account_message_attempts"."authorized_at"<=interval '20 seconds'))
);
--> statement-breakpoint
CREATE TABLE "app"."account_message_deliveries" (
	"id" uuid NOT NULL,
	"challenge_id" uuid NOT NULL,
	"message_identity" uuid NOT NULL,
	"purpose" text NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"not_before" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"attempt_count" smallint DEFAULT 0 NOT NULL,
	"account_revision" bigint NOT NULL,
	"security_epoch" bigint NOT NULL,
	"terminal_at" timestamp (3) with time zone,
	"last_reason" text,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	"user_id" uuid NOT NULL,
	"claim_generation" bigint DEFAULT 0 NOT NULL,
	"claim_owner" uuid,
	"lease_expires_at" timestamp (3) with time zone,
	"heartbeat_at" timestamp (3) with time zone,
	"payload_crypto_version" smallint,
	"payload_key_id" text,
	"payload_nonce" "bytea",
	"payload_ciphertext" "bytea",
	"payload_tag" "bytea",
	"payload_envelope_revision" bigint,
	CONSTRAINT "pk_account_message_deliveries" PRIMARY KEY("id"),
	CONSTRAINT "uq_account_message_deliveries_challenge" UNIQUE("challenge_id"),
	CONSTRAINT "uq_account_message_deliveries_message" UNIQUE("message_identity"),
	CONSTRAINT "uq_account_message_deliveries_owned" UNIQUE("id","user_id"),
	CONSTRAINT "uq_account_message_deliveries_payload_nonce" UNIQUE("payload_key_id","payload_nonce"),
	CONSTRAINT "ck_account_message_deliveries_purpose" CHECK ("app"."account_message_deliveries"."purpose" IN ('registration','password_recovery')),
	CONSTRAINT "ck_account_message_deliveries_state" CHECK ("app"."account_message_deliveries"."state" IN ('pending','deferred','in_progress','provider_accepted','failed','uncertain','cancelled','expired')),
	CONSTRAINT "ck_account_message_deliveries_account_revision" CHECK ("app"."account_message_deliveries"."account_revision">=1),
	CONSTRAINT "ck_account_message_deliveries_security_epoch" CHECK ("app"."account_message_deliveries"."security_epoch">=1),
	CONSTRAINT "ck_account_message_deliveries_last_reason" CHECK ("app"."account_message_deliveries"."last_reason" IS NULL OR (octet_length("app"."account_message_deliveries"."last_reason")<=80 AND octet_length("app"."account_message_deliveries"."last_reason")=length("app"."account_message_deliveries"."last_reason"))),
	CONSTRAINT "ck_account_message_deliveries_revision" CHECK ("app"."account_message_deliveries"."revision">=1),
	CONSTRAINT "ck_account_message_deliveries_claim_generation" CHECK ("app"."account_message_deliveries"."claim_generation">=0),
	CONSTRAINT "ck_account_message_deliveries_payload_key_id" CHECK ("app"."account_message_deliveries"."payload_key_id" IS NULL OR (octet_length("app"."account_message_deliveries"."payload_key_id")<=80 AND octet_length("app"."account_message_deliveries"."payload_key_id")=length("app"."account_message_deliveries"."payload_key_id"))),
	CONSTRAINT "ck_account_message_deliveries_payload_nonce" CHECK ("app"."account_message_deliveries"."payload_nonce" IS NULL OR (octet_length("app"."account_message_deliveries"."payload_nonce")=12)),
	CONSTRAINT "ck_account_message_deliveries_payload_ciphertext" CHECK ("app"."account_message_deliveries"."payload_ciphertext" IS NULL OR (octet_length("app"."account_message_deliveries"."payload_ciphertext") BETWEEN 1 AND 8192)),
	CONSTRAINT "ck_account_message_deliveries_payload_tag" CHECK ("app"."account_message_deliveries"."payload_tag" IS NULL OR (octet_length("app"."account_message_deliveries"."payload_tag")=16)),
	CONSTRAINT "ck_account_message_deliveries_payload_envelope_revision" CHECK ("app"."account_message_deliveries"."payload_envelope_revision" IS NULL OR ("app"."account_message_deliveries"."payload_envelope_revision">=1)),
	CONSTRAINT "ck_account_message_deliveries_row" CHECK (("app"."account_message_deliveries"."attempt_count" BETWEEN 0 AND 3 AND "app"."account_message_deliveries"."expires_at">"app"."account_message_deliveries"."not_before") AND (("app"."account_message_deliveries"."claim_owner" IS NULL)=("app"."account_message_deliveries"."lease_expires_at" IS NULL))),
	CONSTRAINT "ck_account_message_deliveries_payload_complete" CHECK (("app"."account_message_deliveries"."payload_crypto_version" IS NULL AND "app"."account_message_deliveries"."payload_key_id" IS NULL AND "app"."account_message_deliveries"."payload_nonce" IS NULL AND "app"."account_message_deliveries"."payload_ciphertext" IS NULL AND "app"."account_message_deliveries"."payload_tag" IS NULL AND "app"."account_message_deliveries"."payload_envelope_revision" IS NULL) OR ("app"."account_message_deliveries"."payload_crypto_version" IS NOT NULL AND "app"."account_message_deliveries"."payload_crypto_version"=1 AND "app"."account_message_deliveries"."payload_key_id" IS NOT NULL AND "app"."account_message_deliveries"."payload_nonce" IS NOT NULL AND "app"."account_message_deliveries"."payload_ciphertext" IS NOT NULL AND "app"."account_message_deliveries"."payload_tag" IS NOT NULL AND "app"."account_message_deliveries"."payload_envelope_revision" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "app"."api_idempotency_records" (
	"id" uuid NOT NULL,
	"operation" text NOT NULL,
	"key_digest" "bytea" NOT NULL,
	"key_id" text NOT NULL,
	"request_fingerprint" "bytea" NOT NULL,
	"fingerprint_key_id" text NOT NULL,
	"state" text DEFAULT 'in_progress' NOT NULL,
	"resource_id" uuid,
	"resource_revision" bigint,
	"response_status" smallint,
	"safe_result" jsonb,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_api_idempotency_records" PRIMARY KEY("id"),
	CONSTRAINT "uq_api_idempotency_records_operation_key" UNIQUE("user_id","operation","key_id","key_digest"),
	CONSTRAINT "uq_api_idempotency_records_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_api_idempotency_records_operation" CHECK (octet_length("app"."api_idempotency_records"."operation")<=80 AND octet_length("app"."api_idempotency_records"."operation")=length("app"."api_idempotency_records"."operation") AND length(btrim("app"."api_idempotency_records"."operation"))>0),
	CONSTRAINT "ck_api_idempotency_records_key_digest" CHECK (octet_length("app"."api_idempotency_records"."key_digest")=32),
	CONSTRAINT "ck_api_idempotency_records_key_id" CHECK (octet_length("app"."api_idempotency_records"."key_id")<=80 AND octet_length("app"."api_idempotency_records"."key_id")=length("app"."api_idempotency_records"."key_id") AND length(btrim("app"."api_idempotency_records"."key_id"))>0),
	CONSTRAINT "ck_api_idempotency_records_request_fingerprint" CHECK (octet_length("app"."api_idempotency_records"."request_fingerprint")=32),
	CONSTRAINT "ck_api_idempotency_records_fingerprint_key_id" CHECK (octet_length("app"."api_idempotency_records"."fingerprint_key_id")<=80 AND octet_length("app"."api_idempotency_records"."fingerprint_key_id")=length("app"."api_idempotency_records"."fingerprint_key_id") AND length(btrim("app"."api_idempotency_records"."fingerprint_key_id"))>0),
	CONSTRAINT "ck_api_idempotency_records_state" CHECK ("app"."api_idempotency_records"."state" IN ('in_progress','completed','conflict','expired')),
	CONSTRAINT "ck_api_idempotency_records_resource_revision" CHECK ("app"."api_idempotency_records"."resource_revision" IS NULL OR ("app"."api_idempotency_records"."resource_revision">=1)),
	CONSTRAINT "ck_api_idempotency_records_safe_result" CHECK ("app"."api_idempotency_records"."safe_result" IS NULL OR (octet_length("app"."api_idempotency_records"."safe_result"::text)<=8192 AND jsonb_typeof("app"."api_idempotency_records"."safe_result")='object' AND "app"."api_idempotency_records"."safe_result" ?& ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'] AND ("app"."api_idempotency_records"."safe_result"-ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'])='{}'::jsonb AND "app"."api_idempotency_records"."safe_result"->'schemaVersion'='1'::jsonb AND ("app"."api_idempotency_records"."safe_result"->'reasonCode'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'reasonCode')='string' AND "app"."api_idempotency_records"."safe_result"->>'reasonCode' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."api_idempotency_records"."safe_result"->'status'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'status')='string' AND "app"."api_idempotency_records"."safe_result"->>'status' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."api_idempotency_records"."safe_result"->'version'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'version')='string' AND "app"."api_idempotency_records"."safe_result"->>'version' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."api_idempotency_records"."safe_result"->'outcome'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'outcome')='string' AND "app"."api_idempotency_records"."safe_result"->>'outcome' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."api_idempotency_records"."safe_result"->'reference'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'reference')='string' AND "app"."api_idempotency_records"."safe_result"->>'reference' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND ("app"."api_idempotency_records"."safe_result"->'correlationId'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'correlationId')='string' AND "app"."api_idempotency_records"."safe_result"->>'correlationId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND ("app"."api_idempotency_records"."safe_result"->'httpStatus'='null'::jsonb OR (jsonb_typeof("app"."api_idempotency_records"."safe_result"->'httpStatus')='number' AND "app"."api_idempotency_records"."safe_result"->>'httpStatus' ~ '^[1-5][0-9]{2}$')) AND CASE WHEN jsonb_typeof("app"."api_idempotency_records"."safe_result"->'diagnosticCodes')='array' THEN jsonb_array_length("app"."api_idempotency_records"."safe_result"->'diagnosticCodes')<=16 AND NOT jsonb_path_exists("app"."api_idempotency_records"."safe_result", '$.diagnosticCodes[*] ? (@.type() != "string" || !(@ like_regex "^[a-z][a-z0-9_]{0,79}$"))') ELSE false END)),
	CONSTRAINT "ck_api_idempotency_records_revision" CHECK ("app"."api_idempotency_records"."revision">=1),
	CONSTRAINT "ck_api_idempotency_records_row" CHECK ((("app"."api_idempotency_records"."response_status" IS NULL OR "app"."api_idempotency_records"."response_status" BETWEEN 100 AND 599)))
);
--> statement-breakpoint
CREATE TABLE "app"."audit_events" (
	"id" uuid NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_user_id" uuid,
	"actor_reference" text,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid,
	"subject_user_id" uuid,
	"reason_code" text,
	"metadata" jsonb,
	"retain_until" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_audit_events" PRIMARY KEY("id"),
	CONSTRAINT "ck_audit_events_actor_kind" CHECK ("app"."audit_events"."actor_kind" IN ('user','operator','system')),
	CONSTRAINT "ck_audit_events_actor_reference" CHECK ("app"."audit_events"."actor_reference" IS NULL OR (octet_length("app"."audit_events"."actor_reference")<=80 AND octet_length("app"."audit_events"."actor_reference")=length("app"."audit_events"."actor_reference"))),
	CONSTRAINT "ck_audit_events_action" CHECK (octet_length("app"."audit_events"."action")<=80 AND octet_length("app"."audit_events"."action")=length("app"."audit_events"."action") AND length(btrim("app"."audit_events"."action"))>0),
	CONSTRAINT "ck_audit_events_target_type" CHECK (octet_length("app"."audit_events"."target_type")<=80 AND octet_length("app"."audit_events"."target_type")=length("app"."audit_events"."target_type") AND length(btrim("app"."audit_events"."target_type"))>0),
	CONSTRAINT "ck_audit_events_reason_code" CHECK ("app"."audit_events"."reason_code" IS NULL OR (octet_length("app"."audit_events"."reason_code")<=80 AND octet_length("app"."audit_events"."reason_code")=length("app"."audit_events"."reason_code"))),
	CONSTRAINT "ck_audit_events_metadata" CHECK ("app"."audit_events"."metadata" IS NULL OR (octet_length("app"."audit_events"."metadata"::text)<=4096 AND jsonb_typeof("app"."audit_events"."metadata")='object' AND "app"."audit_events"."metadata" ?& ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'] AND ("app"."audit_events"."metadata"-ARRAY['schemaVersion','reasonCode','status','version','reference','correlationId','outcome','diagnosticCodes','httpStatus'])='{}'::jsonb AND "app"."audit_events"."metadata"->'schemaVersion'='1'::jsonb AND ("app"."audit_events"."metadata"->'reasonCode'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'reasonCode')='string' AND "app"."audit_events"."metadata"->>'reasonCode' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."audit_events"."metadata"->'status'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'status')='string' AND "app"."audit_events"."metadata"->>'status' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."audit_events"."metadata"->'version'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'version')='string' AND "app"."audit_events"."metadata"->>'version' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."audit_events"."metadata"->'outcome'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'outcome')='string' AND "app"."audit_events"."metadata"->>'outcome' ~ '^[a-z][a-z0-9_]{0,79}$')) AND ("app"."audit_events"."metadata"->'reference'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'reference')='string' AND "app"."audit_events"."metadata"->>'reference' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND ("app"."audit_events"."metadata"->'correlationId'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'correlationId')='string' AND "app"."audit_events"."metadata"->>'correlationId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')) AND ("app"."audit_events"."metadata"->'httpStatus'='null'::jsonb OR (jsonb_typeof("app"."audit_events"."metadata"->'httpStatus')='number' AND "app"."audit_events"."metadata"->>'httpStatus' ~ '^[1-5][0-9]{2}$')) AND CASE WHEN jsonb_typeof("app"."audit_events"."metadata"->'diagnosticCodes')='array' THEN jsonb_array_length("app"."audit_events"."metadata"->'diagnosticCodes')<=16 AND NOT jsonb_path_exists("app"."audit_events"."metadata", '$.diagnosticCodes[*] ? (@.type() != "string" || !(@ like_regex "^[a-z][a-z0-9_]{0,79}$"))') ELSE false END)),
	CONSTRAINT "ck_audit_events_row" CHECK (("app"."audit_events"."retain_until">="app"."audit_events"."created_at" AND "app"."audit_events"."retain_until"-"app"."audit_events"."created_at"<=interval '2592000 seconds'))
);
--> statement-breakpoint
CREATE TABLE "app"."auth_attempt_buckets" (
	"id" uuid NOT NULL,
	"policy_key" text NOT NULL,
	"scope_kind" text NOT NULL,
	"scope_record_id" uuid,
	"window_seconds" integer NOT NULL,
	"limit_count" integer NOT NULL,
	"blocked_until" timestamp (3) with time zone,
	"last_activity_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_auth_attempt_buckets" PRIMARY KEY("id"),
	CONSTRAINT "ck_auth_attempt_buckets_policy_key" CHECK (octet_length("app"."auth_attempt_buckets"."policy_key")<=80 AND octet_length("app"."auth_attempt_buckets"."policy_key")=length("app"."auth_attempt_buckets"."policy_key") AND length(btrim("app"."auth_attempt_buckets"."policy_key"))>0),
	CONSTRAINT "ck_auth_attempt_buckets_scope_kind" CHECK ("app"."auth_attempt_buckets"."scope_kind" IN ('email','network','account','session')),
	CONSTRAINT "ck_auth_attempt_buckets_revision" CHECK ("app"."auth_attempt_buckets"."revision">=1),
	CONSTRAINT "ck_auth_attempt_buckets_row" CHECK (("app"."auth_attempt_buckets"."window_seconds" BETWEEN 1 AND 86400 AND "app"."auth_attempt_buckets"."limit_count" BETWEEN 1 AND 10000))
);
--> statement-breakpoint
CREATE TABLE "app"."auth_attempt_events" (
	"id" uuid NOT NULL,
	"bucket_id" uuid NOT NULL,
	"admission_id" uuid NOT NULL,
	"operation" text NOT NULL,
	"admitted_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"units" smallint DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_auth_attempt_events" PRIMARY KEY("id"),
	CONSTRAINT "uq_auth_attempt_events_admission" UNIQUE("bucket_id","admission_id"),
	CONSTRAINT "ck_auth_attempt_events_operation" CHECK (octet_length("app"."auth_attempt_events"."operation")<=80 AND octet_length("app"."auth_attempt_events"."operation")=length("app"."auth_attempt_events"."operation") AND length(btrim("app"."auth_attempt_events"."operation"))>0),
	CONSTRAINT "ck_auth_attempt_events_row" CHECK (("app"."auth_attempt_events"."units">0 AND "app"."auth_attempt_events"."expires_at">"app"."auth_attempt_events"."admitted_at"))
);
--> statement-breakpoint
CREATE TABLE "app"."auth_bucket_aliases" (
	"policy_key" text NOT NULL,
	"scope_kind" text NOT NULL,
	"key_id" text NOT NULL,
	"fingerprint" "bytea" NOT NULL,
	"bucket_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"retired_at" timestamp (3) with time zone,
	CONSTRAINT "pk_auth_bucket_aliases" PRIMARY KEY("policy_key","scope_kind","key_id","fingerprint"),
	CONSTRAINT "ck_auth_bucket_aliases_policy_key" CHECK (octet_length("app"."auth_bucket_aliases"."policy_key")<=80 AND octet_length("app"."auth_bucket_aliases"."policy_key")=length("app"."auth_bucket_aliases"."policy_key") AND length(btrim("app"."auth_bucket_aliases"."policy_key"))>0),
	CONSTRAINT "ck_auth_bucket_aliases_scope_kind" CHECK ("app"."auth_bucket_aliases"."scope_kind" IN ('email','network','account','session')),
	CONSTRAINT "ck_auth_bucket_aliases_key_id" CHECK (octet_length("app"."auth_bucket_aliases"."key_id")<=80 AND octet_length("app"."auth_bucket_aliases"."key_id")=length("app"."auth_bucket_aliases"."key_id") AND length(btrim("app"."auth_bucket_aliases"."key_id"))>0),
	CONSTRAINT "ck_auth_bucket_aliases_fingerprint" CHECK (octet_length("app"."auth_bucket_aliases"."fingerprint")=32)
);
--> statement-breakpoint
CREATE TABLE "app"."auth_challenges" (
	"id" uuid NOT NULL,
	"user_id" uuid,
	"flow_key_id" text NOT NULL,
	"flow_digest" "bytea" NOT NULL,
	"purpose" text NOT NULL,
	"state" text NOT NULL,
	"security_epoch" bigint,
	"account_revision" bigint,
	"credential_revision" bigint,
	"code_key_id" text,
	"code_digest" "bytea",
	"candidate_password_phc" text,
	"password_policy_version" text,
	"blocklist_version" text,
	"issued_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"attempt_count" smallint DEFAULT 0 NOT NULL,
	"consumed_at" timestamp (3) with time zone,
	"superseded_by_id" uuid,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_auth_challenges" PRIMARY KEY("id"),
	CONSTRAINT "uq_auth_challenges_owned" UNIQUE("id","user_id"),
	CONSTRAINT "uq_auth_challenges_flow" UNIQUE("flow_key_id","flow_digest"),
	CONSTRAINT "ck_auth_challenges_flow_key_id" CHECK (octet_length("app"."auth_challenges"."flow_key_id")<=80 AND octet_length("app"."auth_challenges"."flow_key_id")=length("app"."auth_challenges"."flow_key_id") AND length(btrim("app"."auth_challenges"."flow_key_id"))>0),
	CONSTRAINT "ck_auth_challenges_flow_digest" CHECK (octet_length("app"."auth_challenges"."flow_digest")=32),
	CONSTRAINT "ck_auth_challenges_purpose" CHECK ("app"."auth_challenges"."purpose" IN ('registration','password_recovery')),
	CONSTRAINT "ck_auth_challenges_state" CHECK ("app"."auth_challenges"."state" IN ('issued','consumed','superseded','exhausted','expired','cancelled','decoy')),
	CONSTRAINT "ck_auth_challenges_security_epoch" CHECK ("app"."auth_challenges"."security_epoch" IS NULL OR ("app"."auth_challenges"."security_epoch">=1)),
	CONSTRAINT "ck_auth_challenges_account_revision" CHECK ("app"."auth_challenges"."account_revision" IS NULL OR ("app"."auth_challenges"."account_revision">=1)),
	CONSTRAINT "ck_auth_challenges_credential_revision" CHECK ("app"."auth_challenges"."credential_revision" IS NULL OR ("app"."auth_challenges"."credential_revision">=1)),
	CONSTRAINT "ck_auth_challenges_code_key_id" CHECK ("app"."auth_challenges"."code_key_id" IS NULL OR (octet_length("app"."auth_challenges"."code_key_id")<=80 AND octet_length("app"."auth_challenges"."code_key_id")=length("app"."auth_challenges"."code_key_id"))),
	CONSTRAINT "ck_auth_challenges_code_digest" CHECK ("app"."auth_challenges"."code_digest" IS NULL OR (octet_length("app"."auth_challenges"."code_digest")=32)),
	CONSTRAINT "ck_auth_challenges_candidate_password_phc" CHECK ("app"."auth_challenges"."candidate_password_phc" IS NULL OR (octet_length("app"."auth_challenges"."candidate_password_phc")<=512 AND octet_length("app"."auth_challenges"."candidate_password_phc")=length("app"."auth_challenges"."candidate_password_phc"))),
	CONSTRAINT "ck_auth_challenges_password_policy_version" CHECK ("app"."auth_challenges"."password_policy_version" IS NULL OR (octet_length("app"."auth_challenges"."password_policy_version")<=40 AND octet_length("app"."auth_challenges"."password_policy_version")=length("app"."auth_challenges"."password_policy_version"))),
	CONSTRAINT "ck_auth_challenges_blocklist_version" CHECK ("app"."auth_challenges"."blocklist_version" IS NULL OR (octet_length("app"."auth_challenges"."blocklist_version")<=80 AND octet_length("app"."auth_challenges"."blocklist_version")=length("app"."auth_challenges"."blocklist_version"))),
	CONSTRAINT "ck_auth_challenges_revision" CHECK ("app"."auth_challenges"."revision">=1),
	CONSTRAINT "ck_auth_challenges_row" CHECK (("app"."auth_challenges"."attempt_count" BETWEEN 0 AND 5 AND "app"."auth_challenges"."expires_at"-"app"."auth_challenges"."issued_at"=interval '600 seconds' AND (("app"."auth_challenges"."code_key_id" IS NULL)=("app"."auth_challenges"."code_digest" IS NULL)) AND (("app"."auth_challenges"."state"='decoy' AND "app"."auth_challenges"."user_id" IS NULL AND "app"."auth_challenges"."code_digest" IS NULL AND "app"."auth_challenges"."candidate_password_phc" IS NULL AND "app"."auth_challenges"."password_policy_version" IS NULL AND "app"."auth_challenges"."blocklist_version" IS NULL) OR ("app"."auth_challenges"."state"<>'decoy' AND "app"."auth_challenges"."user_id" IS NOT NULL)) AND ("app"."auth_challenges"."state"<>'issued' OR ("app"."auth_challenges"."code_digest" IS NOT NULL AND "app"."auth_challenges"."account_revision" IS NOT NULL AND "app"."auth_challenges"."security_epoch" IS NOT NULL)) AND (("app"."auth_challenges"."state"='issued' AND "app"."auth_challenges"."purpose"='registration' AND "app"."auth_challenges"."candidate_password_phc" IS NOT NULL AND "app"."auth_challenges"."password_policy_version" IS NOT NULL AND "app"."auth_challenges"."blocklist_version" IS NOT NULL) OR (("app"."auth_challenges"."state"<>'issued' OR "app"."auth_challenges"."purpose"<>'registration') AND "app"."auth_challenges"."candidate_password_phc" IS NULL AND "app"."auth_challenges"."password_policy_version" IS NULL AND "app"."auth_challenges"."blocklist_version" IS NULL))))
);
--> statement-breakpoint
CREATE TABLE "app"."auth_proof_attempts" (
	"id" uuid NOT NULL,
	"challenge_id" uuid NOT NULL,
	"attempt_number" smallint NOT NULL,
	"reservation_state" text NOT NULL,
	"account_revision" bigint NOT NULL,
	"security_epoch" bigint NOT NULL,
	"credential_revision" bigint,
	"admitted_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"completed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_auth_proof_attempts" PRIMARY KEY("id"),
	CONSTRAINT "uq_auth_proof_attempts_number" UNIQUE("challenge_id","attempt_number"),
	CONSTRAINT "ck_auth_proof_attempts_reservation_state" CHECK ("app"."auth_proof_attempts"."reservation_state" IN ('admitted','proof_valid','committed','rejected','expired')),
	CONSTRAINT "ck_auth_proof_attempts_account_revision" CHECK ("app"."auth_proof_attempts"."account_revision">=1),
	CONSTRAINT "ck_auth_proof_attempts_security_epoch" CHECK ("app"."auth_proof_attempts"."security_epoch">=1),
	CONSTRAINT "ck_auth_proof_attempts_credential_revision" CHECK ("app"."auth_proof_attempts"."credential_revision" IS NULL OR ("app"."auth_proof_attempts"."credential_revision">=1)),
	CONSTRAINT "ck_auth_proof_attempts_row" CHECK (("app"."auth_proof_attempts"."attempt_number" BETWEEN 1 AND 5 AND "app"."auth_proof_attempts"."expires_at">"app"."auth_proof_attempts"."admitted_at"))
);
--> statement-breakpoint
CREATE TABLE "app"."browser_auth_contexts" (
	"id" uuid NOT NULL,
	"digest_key_id" text NOT NULL,
	"context_digest" "bytea" NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"operation_revision" bigint DEFAULT 1 NOT NULL,
	"current_session_id" uuid,
	"current_user_id" uuid,
	"last_operation" text DEFAULT 'none' NOT NULL,
	"last_operation_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_browser_auth_contexts" PRIMARY KEY("id"),
	CONSTRAINT "uq_browser_auth_contexts_digest" UNIQUE("digest_key_id","context_digest"),
	CONSTRAINT "ck_browser_auth_contexts_digest_key_id" CHECK (octet_length("app"."browser_auth_contexts"."digest_key_id")<=80 AND octet_length("app"."browser_auth_contexts"."digest_key_id")=length("app"."browser_auth_contexts"."digest_key_id") AND length(btrim("app"."browser_auth_contexts"."digest_key_id"))>0),
	CONSTRAINT "ck_browser_auth_contexts_context_digest" CHECK (octet_length("app"."browser_auth_contexts"."context_digest")=32),
	CONSTRAINT "ck_browser_auth_contexts_operation_revision" CHECK ("app"."browser_auth_contexts"."operation_revision">=1),
	CONSTRAINT "ck_browser_auth_contexts_last_operation" CHECK ("app"."browser_auth_contexts"."last_operation" IN ('none','login','logout')),
	CONSTRAINT "ck_browser_auth_contexts_revision" CHECK ("app"."browser_auth_contexts"."revision">=1),
	CONSTRAINT "ck_browser_auth_contexts_row" CHECK (("app"."browser_auth_contexts"."expires_at"-"app"."browser_auth_contexts"."created_at"=interval '2592000 seconds' AND (("app"."browser_auth_contexts"."current_session_id" IS NULL)=("app"."browser_auth_contexts"."current_user_id" IS NULL))))
);
--> statement-breakpoint
CREATE TABLE "app"."crypto_key_versions" (
	"key_id" text NOT NULL,
	"algorithm" text NOT NULL,
	"purpose" text NOT NULL,
	"material_fingerprint" "bytea" NOT NULL,
	"state" text NOT NULL,
	"environment_scope" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_crypto_key_versions" PRIMARY KEY("key_id"),
	CONSTRAINT "uq_crypto_key_versions_material" UNIQUE("material_fingerprint"),
	CONSTRAINT "uq_crypto_key_versions_algorithm" UNIQUE("key_id","algorithm"),
	CONSTRAINT "ck_crypto_key_versions_key_id" CHECK (octet_length("app"."crypto_key_versions"."key_id")<=80 AND octet_length("app"."crypto_key_versions"."key_id")=length("app"."crypto_key_versions"."key_id") AND length(btrim("app"."crypto_key_versions"."key_id"))>0),
	CONSTRAINT "ck_crypto_key_versions_algorithm" CHECK ("app"."crypto_key_versions"."algorithm" IN ('aes_256_gcm','hmac_sha256')),
	CONSTRAINT "ck_crypto_key_versions_purpose" CHECK (octet_length("app"."crypto_key_versions"."purpose")<=80 AND octet_length("app"."crypto_key_versions"."purpose")=length("app"."crypto_key_versions"."purpose") AND length(btrim("app"."crypto_key_versions"."purpose"))>0),
	CONSTRAINT "ck_crypto_key_versions_material_fingerprint" CHECK (octet_length("app"."crypto_key_versions"."material_fingerprint")=32),
	CONSTRAINT "ck_crypto_key_versions_state" CHECK ("app"."crypto_key_versions"."state" IN ('prepared','write','read_only','retired')),
	CONSTRAINT "ck_crypto_key_versions_environment_scope" CHECK (octet_length("app"."crypto_key_versions"."environment_scope")<=64 AND octet_length("app"."crypto_key_versions"."environment_scope")=length("app"."crypto_key_versions"."environment_scope") AND length(btrim("app"."crypto_key_versions"."environment_scope"))>0)
);
--> statement-breakpoint
CREATE TABLE "app"."crypto_nonce_reservations" (
	"key_id" text NOT NULL,
	"nonce" "bytea" NOT NULL,
	"key_algorithm" text DEFAULT 'aes_256_gcm' NOT NULL,
	"purpose" text NOT NULL,
	"binding_reference" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_crypto_nonce_reservations" PRIMARY KEY("key_id","nonce"),
	CONSTRAINT "ck_crypto_nonce_reservations_key_id" CHECK (octet_length("app"."crypto_nonce_reservations"."key_id")<=80 AND octet_length("app"."crypto_nonce_reservations"."key_id")=length("app"."crypto_nonce_reservations"."key_id") AND length(btrim("app"."crypto_nonce_reservations"."key_id"))>0),
	CONSTRAINT "ck_crypto_nonce_reservations_nonce" CHECK (octet_length("app"."crypto_nonce_reservations"."nonce")=12),
	CONSTRAINT "ck_crypto_nonce_reservations_key_algorithm" CHECK ("app"."crypto_nonce_reservations"."key_algorithm" IN ('aes_256_gcm')),
	CONSTRAINT "ck_crypto_nonce_reservations_purpose" CHECK (octet_length("app"."crypto_nonce_reservations"."purpose")<=80 AND octet_length("app"."crypto_nonce_reservations"."purpose")=length("app"."crypto_nonce_reservations"."purpose") AND length(btrim("app"."crypto_nonce_reservations"."purpose"))>0),
	CONSTRAINT "ck_crypto_nonce_reservations_binding_reference" CHECK (octet_length("app"."crypto_nonce_reservations"."binding_reference")<=160 AND octet_length("app"."crypto_nonce_reservations"."binding_reference")=length("app"."crypto_nonce_reservations"."binding_reference") AND length(btrim("app"."crypto_nonce_reservations"."binding_reference"))>0)
);
--> statement-breakpoint
CREATE TABLE "app"."deletion_requests" (
	"id" uuid NOT NULL,
	"request_operation_id" uuid NOT NULL,
	"state" text DEFAULT 'requested' NOT NULL,
	"requested_at" timestamp (3) with time zone NOT NULL,
	"effects_closed_at" timestamp (3) with time zone NOT NULL,
	"cleanup_stage" text NOT NULL,
	"last_reason" text,
	"completed_at" timestamp (3) with time zone,
	"private_purge_verified_at" timestamp (3) with time zone,
	"destination_release_verified_at" timestamp (3) with time zone,
	"email_release_verified_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	"user_id" uuid NOT NULL,
	"claim_generation" bigint DEFAULT 0 NOT NULL,
	"claim_owner" uuid,
	"lease_expires_at" timestamp (3) with time zone,
	"heartbeat_at" timestamp (3) with time zone,
	CONSTRAINT "pk_deletion_requests" PRIMARY KEY("id"),
	CONSTRAINT "uq_deletion_requests_account" UNIQUE("user_id"),
	CONSTRAINT "uq_deletion_requests_operation" UNIQUE("request_operation_id"),
	CONSTRAINT "uq_deletion_requests_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_deletion_requests_state" CHECK ("app"."deletion_requests"."state" IN ('requested','processing','blocked','completed')),
	CONSTRAINT "ck_deletion_requests_cleanup_stage" CHECK (octet_length("app"."deletion_requests"."cleanup_stage")<=80 AND octet_length("app"."deletion_requests"."cleanup_stage")=length("app"."deletion_requests"."cleanup_stage") AND length(btrim("app"."deletion_requests"."cleanup_stage"))>0),
	CONSTRAINT "ck_deletion_requests_last_reason" CHECK ("app"."deletion_requests"."last_reason" IS NULL OR (octet_length("app"."deletion_requests"."last_reason")<=80 AND octet_length("app"."deletion_requests"."last_reason")=length("app"."deletion_requests"."last_reason"))),
	CONSTRAINT "ck_deletion_requests_revision" CHECK ("app"."deletion_requests"."revision">=1),
	CONSTRAINT "ck_deletion_requests_claim_generation" CHECK ("app"."deletion_requests"."claim_generation">=0),
	CONSTRAINT "ck_deletion_requests_row" CHECK (("app"."deletion_requests"."state"<>'completed' OR ("app"."deletion_requests"."completed_at" IS NOT NULL AND "app"."deletion_requests"."private_purge_verified_at" IS NOT NULL AND "app"."deletion_requests"."destination_release_verified_at" IS NOT NULL AND "app"."deletion_requests"."email_release_verified_at" IS NOT NULL)) AND (("app"."deletion_requests"."claim_owner" IS NULL)=("app"."deletion_requests"."lease_expires_at" IS NULL)))
);
--> statement-breakpoint
CREATE TABLE "app"."key_rotation_controls" (
	"purpose" text NOT NULL,
	"current_key_id" text NOT NULL,
	"previous_key_id" text,
	"state" text DEFAULT 'active' NOT NULL,
	"transition_reference" text,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_key_rotation_controls" PRIMARY KEY("purpose"),
	CONSTRAINT "ck_key_rotation_controls_purpose" CHECK (octet_length("app"."key_rotation_controls"."purpose")<=80 AND octet_length("app"."key_rotation_controls"."purpose")=length("app"."key_rotation_controls"."purpose") AND length(btrim("app"."key_rotation_controls"."purpose"))>0),
	CONSTRAINT "ck_key_rotation_controls_current_key_id" CHECK (octet_length("app"."key_rotation_controls"."current_key_id")<=80 AND octet_length("app"."key_rotation_controls"."current_key_id")=length("app"."key_rotation_controls"."current_key_id") AND length(btrim("app"."key_rotation_controls"."current_key_id"))>0),
	CONSTRAINT "ck_key_rotation_controls_previous_key_id" CHECK ("app"."key_rotation_controls"."previous_key_id" IS NULL OR (octet_length("app"."key_rotation_controls"."previous_key_id")<=80 AND octet_length("app"."key_rotation_controls"."previous_key_id")=length("app"."key_rotation_controls"."previous_key_id"))),
	CONSTRAINT "ck_key_rotation_controls_state" CHECK ("app"."key_rotation_controls"."state" IN ('active','preparing','blocked')),
	CONSTRAINT "ck_key_rotation_controls_transition_reference" CHECK ("app"."key_rotation_controls"."transition_reference" IS NULL OR (octet_length("app"."key_rotation_controls"."transition_reference")<=80 AND octet_length("app"."key_rotation_controls"."transition_reference")=length("app"."key_rotation_controls"."transition_reference"))),
	CONSTRAINT "ck_key_rotation_controls_revision" CHECK ("app"."key_rotation_controls"."revision">=1),
	CONSTRAINT "ck_key_rotation_controls_row" CHECK (("app"."key_rotation_controls"."previous_key_id" IS NULL OR "app"."key_rotation_controls"."previous_key_id"<>"app"."key_rotation_controls"."current_key_id"))
);
--> statement-breakpoint
CREATE TABLE "app"."password_credentials" (
	"user_id" uuid NOT NULL,
	"password_phc" text NOT NULL,
	"password_policy_version" text NOT NULL,
	"blocklist_version" text NOT NULL,
	"changed_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_password_credentials" PRIMARY KEY("user_id"),
	CONSTRAINT "ck_password_credentials_password_phc" CHECK (octet_length("app"."password_credentials"."password_phc")<=512 AND octet_length("app"."password_credentials"."password_phc")=length("app"."password_credentials"."password_phc") AND length(btrim("app"."password_credentials"."password_phc"))>0),
	CONSTRAINT "ck_password_credentials_password_policy_version" CHECK (octet_length("app"."password_credentials"."password_policy_version")<=40 AND octet_length("app"."password_credentials"."password_policy_version")=length("app"."password_credentials"."password_policy_version") AND length(btrim("app"."password_credentials"."password_policy_version"))>0),
	CONSTRAINT "ck_password_credentials_blocklist_version" CHECK (octet_length("app"."password_credentials"."blocklist_version")<=80 AND octet_length("app"."password_credentials"."blocklist_version")=length("app"."password_credentials"."blocklist_version") AND length(btrim("app"."password_credentials"."blocklist_version"))>0),
	CONSTRAINT "ck_password_credentials_revision" CHECK ("app"."password_credentials"."revision">=1)
);
--> statement-breakpoint
CREATE TABLE "app"."preauth_contexts" (
	"id" uuid NOT NULL,
	"digest_key_id" text NOT NULL,
	"context_digest" "bytea" NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"csrf_revision" bigint DEFAULT 1 NOT NULL,
	"consumed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "pk_preauth_contexts" PRIMARY KEY("id"),
	CONSTRAINT "uq_preauth_contexts_digest" UNIQUE("digest_key_id","context_digest"),
	CONSTRAINT "ck_preauth_contexts_digest_key_id" CHECK (octet_length("app"."preauth_contexts"."digest_key_id")<=80 AND octet_length("app"."preauth_contexts"."digest_key_id")=length("app"."preauth_contexts"."digest_key_id") AND length(btrim("app"."preauth_contexts"."digest_key_id"))>0),
	CONSTRAINT "ck_preauth_contexts_context_digest" CHECK (octet_length("app"."preauth_contexts"."context_digest")=32),
	CONSTRAINT "ck_preauth_contexts_csrf_revision" CHECK ("app"."preauth_contexts"."csrf_revision">=1),
	CONSTRAINT "ck_preauth_contexts_row" CHECK (("app"."preauth_contexts"."expires_at"-"app"."preauth_contexts"."created_at"=interval '1800 seconds'))
);
--> statement-breakpoint
CREATE TABLE "app"."reauth_grants" (
	"id" uuid NOT NULL,
	"digest_key_id" text NOT NULL,
	"grant_digest" "bytea" NOT NULL,
	"session_id" uuid NOT NULL,
	"security_epoch" bigint NOT NULL,
	"action" text NOT NULL,
	"bound_record_id" uuid,
	"bound_revision" bigint,
	"issued_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"consumed_at" timestamp (3) with time zone,
	"invalidated_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_reauth_grants" PRIMARY KEY("id"),
	CONSTRAINT "uq_reauth_grants_digest" UNIQUE("digest_key_id","grant_digest"),
	CONSTRAINT "uq_reauth_grants_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_reauth_grants_digest_key_id" CHECK (octet_length("app"."reauth_grants"."digest_key_id")<=80 AND octet_length("app"."reauth_grants"."digest_key_id")=length("app"."reauth_grants"."digest_key_id") AND length(btrim("app"."reauth_grants"."digest_key_id"))>0),
	CONSTRAINT "ck_reauth_grants_grant_digest" CHECK (octet_length("app"."reauth_grants"."grant_digest")=32),
	CONSTRAINT "ck_reauth_grants_security_epoch" CHECK ("app"."reauth_grants"."security_epoch">=1),
	CONSTRAINT "ck_reauth_grants_action" CHECK ("app"."reauth_grants"."action" IN ('password_change','account_delete','logout_all','session_revoke','telegram_confirm','telegram_replace','destination_release')),
	CONSTRAINT "ck_reauth_grants_bound_revision" CHECK ("app"."reauth_grants"."bound_revision" IS NULL OR ("app"."reauth_grants"."bound_revision">=1)),
	CONSTRAINT "ck_reauth_grants_row" CHECK (("app"."reauth_grants"."expires_at"-"app"."reauth_grants"."issued_at"=interval '300 seconds' AND (("app"."reauth_grants"."bound_record_id" IS NULL)=("app"."reauth_grants"."bound_revision" IS NULL))))
);
--> statement-breakpoint
CREATE TABLE "app"."session_rotation_replays" (
	"id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"rotation_version" bigint NOT NULL,
	"operation_digest" "bytea" NOT NULL,
	"operation_key_id" text NOT NULL,
	"old_renewal_token_id" uuid NOT NULL,
	"replacement_access_token_id" uuid NOT NULL,
	"replacement_renewal_token_id" uuid NOT NULL,
	"committed_at" timestamp (3) with time zone NOT NULL,
	"replay_expires_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"user_id" uuid NOT NULL,
	"payload_crypto_version" smallint,
	"payload_key_id" text,
	"payload_nonce" "bytea",
	"payload_ciphertext" "bytea",
	"payload_tag" "bytea",
	"payload_envelope_revision" bigint,
	CONSTRAINT "pk_session_rotation_replays" PRIMARY KEY("id"),
	CONSTRAINT "uq_session_rotation_replays_rotation" UNIQUE("session_id","rotation_version"),
	CONSTRAINT "uq_session_rotation_replays_operation" UNIQUE("session_id","operation_key_id","operation_digest"),
	CONSTRAINT "uq_session_rotation_replays_owned" UNIQUE("id","user_id"),
	CONSTRAINT "uq_session_rotation_replays_payload_nonce" UNIQUE("payload_key_id","payload_nonce"),
	CONSTRAINT "ck_session_rotation_replays_rotation_version" CHECK ("app"."session_rotation_replays"."rotation_version">=1),
	CONSTRAINT "ck_session_rotation_replays_operation_digest" CHECK (octet_length("app"."session_rotation_replays"."operation_digest")=32),
	CONSTRAINT "ck_session_rotation_replays_operation_key_id" CHECK (octet_length("app"."session_rotation_replays"."operation_key_id")<=80 AND octet_length("app"."session_rotation_replays"."operation_key_id")=length("app"."session_rotation_replays"."operation_key_id") AND length(btrim("app"."session_rotation_replays"."operation_key_id"))>0),
	CONSTRAINT "ck_session_rotation_replays_payload_key_id" CHECK ("app"."session_rotation_replays"."payload_key_id" IS NULL OR (octet_length("app"."session_rotation_replays"."payload_key_id")<=80 AND octet_length("app"."session_rotation_replays"."payload_key_id")=length("app"."session_rotation_replays"."payload_key_id"))),
	CONSTRAINT "ck_session_rotation_replays_payload_nonce" CHECK ("app"."session_rotation_replays"."payload_nonce" IS NULL OR (octet_length("app"."session_rotation_replays"."payload_nonce")=12)),
	CONSTRAINT "ck_session_rotation_replays_payload_ciphertext" CHECK ("app"."session_rotation_replays"."payload_ciphertext" IS NULL OR (octet_length("app"."session_rotation_replays"."payload_ciphertext") BETWEEN 1 AND 8192)),
	CONSTRAINT "ck_session_rotation_replays_payload_tag" CHECK ("app"."session_rotation_replays"."payload_tag" IS NULL OR (octet_length("app"."session_rotation_replays"."payload_tag")=16)),
	CONSTRAINT "ck_session_rotation_replays_payload_envelope_revision" CHECK ("app"."session_rotation_replays"."payload_envelope_revision" IS NULL OR ("app"."session_rotation_replays"."payload_envelope_revision">=1)),
	CONSTRAINT "ck_session_rotation_replays_row" CHECK (("app"."session_rotation_replays"."replay_expires_at"-"app"."session_rotation_replays"."committed_at"=interval '60 seconds')),
	CONSTRAINT "ck_session_rotation_replays_payload_complete" CHECK (("app"."session_rotation_replays"."payload_crypto_version" IS NULL AND "app"."session_rotation_replays"."payload_key_id" IS NULL AND "app"."session_rotation_replays"."payload_nonce" IS NULL AND "app"."session_rotation_replays"."payload_ciphertext" IS NULL AND "app"."session_rotation_replays"."payload_tag" IS NULL AND "app"."session_rotation_replays"."payload_envelope_revision" IS NULL) OR ("app"."session_rotation_replays"."payload_crypto_version" IS NOT NULL AND "app"."session_rotation_replays"."payload_crypto_version"=1 AND "app"."session_rotation_replays"."payload_key_id" IS NOT NULL AND "app"."session_rotation_replays"."payload_nonce" IS NOT NULL AND "app"."session_rotation_replays"."payload_ciphertext" IS NOT NULL AND "app"."session_rotation_replays"."payload_tag" IS NOT NULL AND "app"."session_rotation_replays"."payload_envelope_revision" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "app"."session_tokens" (
	"id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"transport" text NOT NULL,
	"digest_key_id" text NOT NULL,
	"token_digest" "bytea" NOT NULL,
	"rotation_version" bigint NOT NULL,
	"state" text NOT NULL,
	"issued_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"consumed_at" timestamp (3) with time zone,
	"consumed_operation_digest" "bytea",
	"revoked_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_session_tokens" PRIMARY KEY("id"),
	CONSTRAINT "uq_session_tokens_digest" UNIQUE("digest_key_id","token_digest"),
	CONSTRAINT "uq_session_tokens_rotation_kind" UNIQUE("session_id","rotation_version","kind"),
	CONSTRAINT "uq_session_tokens_family" UNIQUE("id","session_id","user_id"),
	CONSTRAINT "uq_session_tokens_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_session_tokens_kind" CHECK ("app"."session_tokens"."kind" IN ('access','renewal')),
	CONSTRAINT "ck_session_tokens_transport" CHECK ("app"."session_tokens"."transport" IN ('web','native')),
	CONSTRAINT "ck_session_tokens_digest_key_id" CHECK (octet_length("app"."session_tokens"."digest_key_id")<=80 AND octet_length("app"."session_tokens"."digest_key_id")=length("app"."session_tokens"."digest_key_id") AND length(btrim("app"."session_tokens"."digest_key_id"))>0),
	CONSTRAINT "ck_session_tokens_token_digest" CHECK (octet_length("app"."session_tokens"."token_digest")=32),
	CONSTRAINT "ck_session_tokens_rotation_version" CHECK ("app"."session_tokens"."rotation_version">=1),
	CONSTRAINT "ck_session_tokens_state" CHECK ("app"."session_tokens"."state" IN ('current','consumed','revoked','expired')),
	CONSTRAINT "ck_session_tokens_consumed_operation_digest" CHECK ("app"."session_tokens"."consumed_operation_digest" IS NULL OR (octet_length("app"."session_tokens"."consumed_operation_digest")=32)),
	CONSTRAINT "ck_session_tokens_row" CHECK (("app"."session_tokens"."expires_at">"app"."session_tokens"."issued_at" AND ("app"."session_tokens"."kind"<>'access' OR "app"."session_tokens"."expires_at"-"app"."session_tokens"."issued_at"<=interval '900 seconds') AND (("app"."session_tokens"."state"='consumed' AND "app"."session_tokens"."kind"='renewal' AND "app"."session_tokens"."consumed_at" IS NOT NULL AND "app"."session_tokens"."consumed_operation_digest" IS NOT NULL) OR ("app"."session_tokens"."state"<>'consumed' AND "app"."session_tokens"."consumed_at" IS NULL AND "app"."session_tokens"."consumed_operation_digest" IS NULL))))
);
--> statement-breakpoint
CREATE TABLE "app"."sessions" (
	"id" uuid NOT NULL,
	"transport" text NOT NULL,
	"state" text DEFAULT 'active' NOT NULL,
	"security_epoch" bigint NOT NULL,
	"issued_at" timestamp (3) with time zone NOT NULL,
	"absolute_expires_at" timestamp (3) with time zone NOT NULL,
	"idle_expires_at" timestamp (3) with time zone NOT NULL,
	"last_used_at" timestamp (3) with time zone NOT NULL,
	"revoked_at" timestamp (3) with time zone,
	"revocation_reason" text,
	"rotation_version" bigint DEFAULT 1 NOT NULL,
	"settling_until" timestamp (3) with time zone,
	"csrf_revision" bigint DEFAULT 1 NOT NULL,
	"client_label" text,
	"browser_context_id" uuid,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_sessions" PRIMARY KEY("id"),
	CONSTRAINT "uq_sessions_owned" UNIQUE("id","user_id"),
	CONSTRAINT "ck_sessions_transport" CHECK ("app"."sessions"."transport" IN ('web','native')),
	CONSTRAINT "ck_sessions_state" CHECK ("app"."sessions"."state" IN ('active','revoked','expired')),
	CONSTRAINT "ck_sessions_security_epoch" CHECK ("app"."sessions"."security_epoch">=1),
	CONSTRAINT "ck_sessions_revocation_reason" CHECK ("app"."sessions"."revocation_reason" IS NULL OR (octet_length("app"."sessions"."revocation_reason")<=80 AND octet_length("app"."sessions"."revocation_reason")=length("app"."sessions"."revocation_reason"))),
	CONSTRAINT "ck_sessions_rotation_version" CHECK ("app"."sessions"."rotation_version">=1),
	CONSTRAINT "ck_sessions_csrf_revision" CHECK ("app"."sessions"."csrf_revision">=1),
	CONSTRAINT "ck_sessions_client_label" CHECK ("app"."sessions"."client_label" IS NULL OR (length("app"."sessions"."client_label")<=80 AND octet_length("app"."sessions"."client_label")<=320)),
	CONSTRAINT "ck_sessions_revision" CHECK ("app"."sessions"."revision">=1),
	CONSTRAINT "ck_sessions_row" CHECK (("app"."sessions"."absolute_expires_at"-"app"."sessions"."issued_at"=interval '2592000 seconds' AND "app"."sessions"."idle_expires_at">"app"."sessions"."issued_at" AND "app"."sessions"."last_used_at">="app"."sessions"."issued_at" AND ("app"."sessions"."transport"='web' OR "app"."sessions"."browser_context_id" IS NULL) AND (("app"."sessions"."state"='revoked' AND "app"."sessions"."revoked_at" IS NOT NULL AND "app"."sessions"."revocation_reason" IS NOT NULL) OR ("app"."sessions"."state"<>'revoked' AND "app"."sessions"."revoked_at" IS NULL AND "app"."sessions"."revocation_reason" IS NULL))))
);
--> statement-breakpoint
CREATE TABLE "app"."user_preferences" (
	"user_id" uuid NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"global_alerts_paused" boolean DEFAULT false NOT NULL,
	"telegram_alerts_enabled" boolean DEFAULT false NOT NULL,
	"quiet_hours_enabled" boolean DEFAULT false NOT NULL,
	"quiet_start_minute" smallint,
	"quiet_end_minute" smallint,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_user_preferences" PRIMARY KEY("user_id"),
	CONSTRAINT "ck_user_preferences_timezone" CHECK (octet_length("app"."user_preferences"."timezone")<=80 AND octet_length("app"."user_preferences"."timezone")=length("app"."user_preferences"."timezone") AND length(btrim("app"."user_preferences"."timezone"))>0),
	CONSTRAINT "ck_user_preferences_revision" CHECK ("app"."user_preferences"."revision">=1),
	CONSTRAINT "ck_user_preferences_row" CHECK ((("app"."user_preferences"."quiet_start_minute" IS NULL OR "app"."user_preferences"."quiet_start_minute" BETWEEN 0 AND 1439) AND ("app"."user_preferences"."quiet_end_minute" IS NULL OR "app"."user_preferences"."quiet_end_minute" BETWEEN 0 AND 1439) AND ((NOT "app"."user_preferences"."quiet_hours_enabled" AND "app"."user_preferences"."quiet_start_minute" IS NULL AND "app"."user_preferences"."quiet_end_minute" IS NULL) OR ("app"."user_preferences"."quiet_hours_enabled" AND "app"."user_preferences"."quiet_start_minute" IS NOT NULL AND "app"."user_preferences"."quiet_end_minute" IS NOT NULL AND "app"."user_preferences"."quiet_start_minute"<>"app"."user_preferences"."quiet_end_minute"))))
);
--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" uuid NOT NULL,
	"email_address" text,
	"canonical_email" text,
	"email_normalization_version" text DEFAULT 'email-ascii-v1' NOT NULL,
	"display_name" text,
	"status" text DEFAULT 'pending_verification' NOT NULL,
	"email_verified_at" timestamp (3) with time zone,
	"pending_expires_at" timestamp (3) with time zone,
	"security_epoch" bigint DEFAULT 1 NOT NULL,
	"control_revision" bigint DEFAULT 1 NOT NULL,
	"external_effects_enabled" boolean DEFAULT false NOT NULL,
	"deletion_requested_at" timestamp (3) with time zone,
	"deleted_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT clock_timestamp() NOT NULL,
	"revision" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "pk_users" PRIMARY KEY("id"),
	CONSTRAINT "uq_users_email" UNIQUE("canonical_email"),
	CONSTRAINT "ck_users_email_address" CHECK ("app"."users"."email_address" IS NULL OR (octet_length("app"."users"."email_address")<=254 AND octet_length("app"."users"."email_address")=length("app"."users"."email_address"))),
	CONSTRAINT "ck_users_canonical_email" CHECK ("app"."users"."canonical_email" IS NULL OR (octet_length("app"."users"."canonical_email")<=254 AND octet_length("app"."users"."canonical_email")=length("app"."users"."canonical_email"))),
	CONSTRAINT "ck_users_email_normalization_version" CHECK (octet_length("app"."users"."email_normalization_version")<=40 AND octet_length("app"."users"."email_normalization_version")=length("app"."users"."email_normalization_version") AND length(btrim("app"."users"."email_normalization_version"))>0),
	CONSTRAINT "ck_users_display_name" CHECK ("app"."users"."display_name" IS NULL OR (length("app"."users"."display_name")<=80 AND octet_length("app"."users"."display_name")<=320)),
	CONSTRAINT "ck_users_status" CHECK ("app"."users"."status" IN ('pending_verification','active','suspended','deletion_requested','deleting','deleted')),
	CONSTRAINT "ck_users_security_epoch" CHECK ("app"."users"."security_epoch">=1),
	CONSTRAINT "ck_users_control_revision" CHECK ("app"."users"."control_revision">=1),
	CONSTRAINT "ck_users_revision" CHECK ("app"."users"."revision">=1),
	CONSTRAINT "ck_users_row" CHECK (((("app"."users"."status"='deleted' AND "app"."users"."email_address" IS NULL AND "app"."users"."canonical_email" IS NULL AND "app"."users"."display_name" IS NULL) OR ("app"."users"."status"<>'deleted' AND "app"."users"."email_address" IS NOT NULL AND "app"."users"."canonical_email" IS NOT NULL)) AND ("app"."users"."canonical_email" IS NULL OR "app"."users"."canonical_email"=lower("app"."users"."email_address")) AND ("app"."users"."status"<>'active' OR "app"."users"."email_verified_at" IS NOT NULL) AND ("app"."users"."status"='active' OR NOT "app"."users"."external_effects_enabled")))
);
--> statement-breakpoint
ALTER TABLE "app"."account_message_attempts" ADD CONSTRAINT "fk_account_message_attempts_delivery" FOREIGN KEY ("delivery_id","user_id") REFERENCES "app"."account_message_deliveries"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."account_message_attempts" ADD CONSTRAINT "fk_account_message_attempts_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."account_message_deliveries" ADD CONSTRAINT "fk_account_message_deliveries_challenge" FOREIGN KEY ("challenge_id","user_id") REFERENCES "app"."auth_challenges"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."account_message_deliveries" ADD CONSTRAINT "fk_account_message_deliveries_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."account_message_deliveries" ADD CONSTRAINT "fk_account_message_deliveries_payload_nonce" FOREIGN KEY ("payload_key_id","payload_nonce") REFERENCES "app"."crypto_nonce_reservations"("key_id","nonce") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."api_idempotency_records" ADD CONSTRAINT "fk_api_idempotency_records_key" FOREIGN KEY ("key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."api_idempotency_records" ADD CONSTRAINT "fk_api_idempotency_records_fingerprint_key" FOREIGN KEY ("fingerprint_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."api_idempotency_records" ADD CONSTRAINT "fk_api_idempotency_records_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "fk_audit_events_actor_user" FOREIGN KEY ("actor_user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."audit_events" ADD CONSTRAINT "fk_audit_events_subject_user" FOREIGN KEY ("subject_user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_attempt_events" ADD CONSTRAINT "fk_auth_attempt_events_bucket" FOREIGN KEY ("bucket_id") REFERENCES "app"."auth_attempt_buckets"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_bucket_aliases" ADD CONSTRAINT "fk_auth_bucket_aliases_bucket" FOREIGN KEY ("bucket_id") REFERENCES "app"."auth_attempt_buckets"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_bucket_aliases" ADD CONSTRAINT "fk_auth_bucket_aliases_key" FOREIGN KEY ("key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_challenges" ADD CONSTRAINT "fk_auth_challenges_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_challenges" ADD CONSTRAINT "fk_auth_challenges_flow_key" FOREIGN KEY ("flow_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_challenges" ADD CONSTRAINT "fk_auth_challenges_code_key" FOREIGN KEY ("code_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_challenges" ADD CONSTRAINT "fk_auth_challenges_superseded_by" FOREIGN KEY ("superseded_by_id") REFERENCES "app"."auth_challenges"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."auth_proof_attempts" ADD CONSTRAINT "fk_auth_proof_attempts_challenge" FOREIGN KEY ("challenge_id") REFERENCES "app"."auth_challenges"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ADD CONSTRAINT "fk_browser_auth_contexts_current_session" FOREIGN KEY ("current_session_id","current_user_id") REFERENCES "app"."sessions"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ADD CONSTRAINT "fk_browser_auth_contexts_current_user" FOREIGN KEY ("current_user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."browser_auth_contexts" ADD CONSTRAINT "fk_browser_auth_contexts_digest_key" FOREIGN KEY ("digest_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."crypto_nonce_reservations" ADD CONSTRAINT "fk_crypto_nonce_reservations_key_algorithm" FOREIGN KEY ("key_id","key_algorithm") REFERENCES "app"."crypto_key_versions"("key_id","algorithm") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."deletion_requests" ADD CONSTRAINT "fk_deletion_requests_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."key_rotation_controls" ADD CONSTRAINT "fk_key_rotation_controls_current_key" FOREIGN KEY ("current_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."key_rotation_controls" ADD CONSTRAINT "fk_key_rotation_controls_previous_key" FOREIGN KEY ("previous_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."password_credentials" ADD CONSTRAINT "fk_password_credentials_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."preauth_contexts" ADD CONSTRAINT "fk_preauth_contexts_digest_key" FOREIGN KEY ("digest_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."reauth_grants" ADD CONSTRAINT "fk_reauth_grants_session" FOREIGN KEY ("session_id","user_id") REFERENCES "app"."sessions"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."reauth_grants" ADD CONSTRAINT "fk_reauth_grants_digest_key" FOREIGN KEY ("digest_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."reauth_grants" ADD CONSTRAINT "fk_reauth_grants_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_session" FOREIGN KEY ("session_id","user_id") REFERENCES "app"."sessions"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_operation_key" FOREIGN KEY ("operation_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_old_renewal" FOREIGN KEY ("old_renewal_token_id","session_id","user_id") REFERENCES "app"."session_tokens"("id","session_id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_replacement_access" FOREIGN KEY ("replacement_access_token_id","session_id","user_id") REFERENCES "app"."session_tokens"("id","session_id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_replacement_renewal" FOREIGN KEY ("replacement_renewal_token_id","session_id","user_id") REFERENCES "app"."session_tokens"("id","session_id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_rotation_replays" ADD CONSTRAINT "fk_session_rotation_replays_payload_nonce" FOREIGN KEY ("payload_key_id","payload_nonce") REFERENCES "app"."crypto_nonce_reservations"("key_id","nonce") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_tokens" ADD CONSTRAINT "fk_session_tokens_session" FOREIGN KEY ("session_id","user_id") REFERENCES "app"."sessions"("id","user_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_tokens" ADD CONSTRAINT "fk_session_tokens_digest_key" FOREIGN KEY ("digest_key_id") REFERENCES "app"."crypto_key_versions"("key_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."session_tokens" ADD CONSTRAINT "fk_session_tokens_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."sessions" ADD CONSTRAINT "fk_sessions_browser_context" FOREIGN KEY ("browser_context_id") REFERENCES "app"."browser_auth_contexts"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."sessions" ADD CONSTRAINT "fk_sessions_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "app"."user_preferences" ADD CONSTRAINT "fk_user_preferences_user" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
CREATE INDEX "ix_account_message_attempts_delivery_ref" ON "app"."account_message_attempts" USING btree ("delivery_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_account_message_attempts_user_ref" ON "app"."account_message_attempts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_due" ON "app"."account_message_deliveries" USING btree ("state","not_before","id") WHERE "app"."account_message_deliveries"."state" IN ('pending','deferred');--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_expiry" ON "app"."account_message_deliveries" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_challenge_ref" ON "app"."account_message_deliveries" USING btree ("challenge_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_account_message_deliveries_user_ref" ON "app"."account_message_deliveries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_api_idempotency_records_expiry" ON "app"."api_idempotency_records" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_api_idempotency_records_key_ref" ON "app"."api_idempotency_records" USING btree ("key_id");--> statement-breakpoint
CREATE INDEX "ix_api_idempotency_records_fingerprint_key_ref" ON "app"."api_idempotency_records" USING btree ("fingerprint_key_id");--> statement-breakpoint
CREATE INDEX "ix_audit_events_subject" ON "app"."audit_events" USING btree ("subject_user_id","created_at" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "ix_audit_events_retention" ON "app"."audit_events" USING btree ("retain_until","id");--> statement-breakpoint
CREATE INDEX "ix_audit_events_actor_user_ref" ON "app"."audit_events" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "ix_auth_attempt_events_window" ON "app"."auth_attempt_events" USING btree ("bucket_id","admitted_at","id");--> statement-breakpoint
CREATE INDEX "ix_auth_attempt_events_expiry" ON "app"."auth_attempt_events" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_auth_bucket_aliases_bucket_ref" ON "app"."auth_bucket_aliases" USING btree ("bucket_id");--> statement-breakpoint
CREATE INDEX "ix_auth_bucket_aliases_key_ref" ON "app"."auth_bucket_aliases" USING btree ("key_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_auth_challenges_current" ON "app"."auth_challenges" USING btree ("user_id","purpose") WHERE "app"."auth_challenges"."state"='issued';--> statement-breakpoint
CREATE INDEX "ix_auth_challenges_expiry" ON "app"."auth_challenges" USING btree ("state","expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_auth_challenges_user_ref" ON "app"."auth_challenges" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_auth_challenges_code_key_ref" ON "app"."auth_challenges" USING btree ("code_key_id");--> statement-breakpoint
CREATE INDEX "ix_auth_challenges_superseded_by_ref" ON "app"."auth_challenges" USING btree ("superseded_by_id");--> statement-breakpoint
CREATE INDEX "ix_browser_auth_contexts_expiry" ON "app"."browser_auth_contexts" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_browser_auth_contexts_current_session_ref" ON "app"."browser_auth_contexts" USING btree ("current_session_id","current_user_id");--> statement-breakpoint
CREATE INDEX "ix_browser_auth_contexts_current_user_ref" ON "app"."browser_auth_contexts" USING btree ("current_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_crypto_key_versions_writer" ON "app"."crypto_key_versions" USING btree ("environment_scope","purpose") WHERE "app"."crypto_key_versions"."state"='write';--> statement-breakpoint
CREATE INDEX "ix_crypto_nonce_reservations_key_algorithm_ref" ON "app"."crypto_nonce_reservations" USING btree ("key_id","key_algorithm");--> statement-breakpoint
CREATE INDEX "ix_key_rotation_controls_current_key_ref" ON "app"."key_rotation_controls" USING btree ("current_key_id");--> statement-breakpoint
CREATE INDEX "ix_key_rotation_controls_previous_key_ref" ON "app"."key_rotation_controls" USING btree ("previous_key_id");--> statement-breakpoint
CREATE INDEX "ix_preauth_contexts_expiry" ON "app"."preauth_contexts" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_reauth_grants_expiry" ON "app"."reauth_grants" USING btree ("expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_reauth_grants_session_ref" ON "app"."reauth_grants" USING btree ("session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_reauth_grants_user_ref" ON "app"."reauth_grants" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_expiry" ON "app"."session_rotation_replays" USING btree ("replay_expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_session_ref" ON "app"."session_rotation_replays" USING btree ("session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_operation_key_ref" ON "app"."session_rotation_replays" USING btree ("operation_key_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_old_renewal_ref" ON "app"."session_rotation_replays" USING btree ("old_renewal_token_id","session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_replacement_access_ref" ON "app"."session_rotation_replays" USING btree ("replacement_access_token_id","session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_replacement_renewal_ref" ON "app"."session_rotation_replays" USING btree ("replacement_renewal_token_id","session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_session_rotation_replays_user_ref" ON "app"."session_rotation_replays" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_session_tokens_current_kind" ON "app"."session_tokens" USING btree ("session_id","kind") WHERE "app"."session_tokens"."state"='current';--> statement-breakpoint
CREATE INDEX "ix_session_tokens_session_ref" ON "app"."session_tokens" USING btree ("session_id","user_id");--> statement-breakpoint
CREATE INDEX "ix_session_tokens_user_ref" ON "app"."session_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_sessions_owner_state" ON "app"."sessions" USING btree ("user_id","state","last_used_at" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "ix_sessions_expiry" ON "app"."sessions" USING btree ("state","absolute_expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_sessions_idle" ON "app"."sessions" USING btree ("state","idle_expires_at","id");--> statement-breakpoint
CREATE INDEX "ix_sessions_browser_context_ref" ON "app"."sessions" USING btree ("browser_context_id");--> statement-breakpoint
ALTER TABLE "app"."outbox_events" ADD CONSTRAINT "ck_outbox_events_row" CHECK (("app"."outbox_events"."claim_owner" IS NULL)=("app"."outbox_events"."lease_expires_at" IS NULL));