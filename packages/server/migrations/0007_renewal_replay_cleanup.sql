CREATE INDEX "ix_session_rotation_replays_payload_cleanup" ON "app"."session_rotation_replays" USING btree ("replay_expires_at","id") WHERE "app"."session_rotation_replays"."payload_ciphertext" IS NOT NULL;
--> statement-breakpoint
CREATE FUNCTION app.auth_expire_renewal_replays(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE erased integer;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 20 THEN
    RAISE EXCEPTION 'Invalid cleanup bound';
  END IF;
  WITH due AS MATERIALIZED (
    SELECT id FROM app.session_rotation_replays
    WHERE payload_ciphertext IS NOT NULL AND replay_expires_at <= clock_timestamp()
    ORDER BY replay_expires_at,id LIMIT p_limit FOR UPDATE SKIP LOCKED
  )
  UPDATE app.session_rotation_replays r
  SET payload_crypto_version=NULL,payload_key_id=NULL,payload_nonce=NULL,
      payload_ciphertext=NULL,payload_tag=NULL,payload_envelope_revision=NULL
  FROM due WHERE r.id=due.id AND r.replay_expires_at<=clock_timestamp();
  GET DIAGNOSTICS erased = ROW_COUNT;
  RETURN erased;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_expire_renewal_replays(integer) FROM PUBLIC;
