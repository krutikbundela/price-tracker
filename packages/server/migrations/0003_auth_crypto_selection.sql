-- Runtime SELECT-only key metadata is insufficient for row locking. This narrow
-- owner-executed reader supplies shared selection locks without key UPDATE rights.
CREATE FUNCTION app.auth_crypto_selection(p_purpose text, p_environment text)
RETURNS TABLE (
  key_id text, purpose text, algorithm text, material_fingerprint bytea,
  key_state text, environment_scope text, current_key_id text,
  previous_key_id text, control_state text
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $body$
BEGIN
  IF right(session_user, 7) = '_worker' AND p_purpose <> 'account_mail' THEN
    RAISE EXCEPTION 'Cryptographic selection unavailable' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM app.key_rotation_controls AS c
    WHERE c.purpose=p_purpose FOR SHARE;
  RETURN QUERY
  SELECT k.key_id,k.purpose,k.algorithm,k.material_fingerprint,k.state,
         k.environment_scope,c.current_key_id,c.previous_key_id,c.state
    FROM app.key_rotation_controls AS c
    JOIN app.crypto_key_versions AS k
      ON k.key_id=c.current_key_id OR k.key_id=c.previous_key_id
   WHERE c.purpose=p_purpose AND k.environment_scope=p_environment
   ORDER BY k.key_id
   FOR SHARE OF k;
END;
$body$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app.auth_crypto_selection(text,text) FROM PUBLIC;
