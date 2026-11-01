import { test, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { NativeSession, WebBootstrap, WebSession } from '@price-tracker/contracts';
import {
  quarantineRestoredAuth,
  loadConfiguration,
  Database,
  AuthCrypto,
} from '@price-tracker/server';
import { runConfiguration, connectRun } from '@price-tracker/test-support/node';
import { browserAuthFixture, cookieJar } from './support/browser-auth-fixture.js';

test('isolated quarantine rejects wrong scope/live connections and blocks restored authority/writers without reopening', async () => {
  const f = await browserAuthFixture({ flows: true, grants: true, renewal: true });
  try {
    const a = await f.account(),
      login = await f.inject({
        method: 'POST',
        url: '/api/v1/auth/native/login',
        headers: { 'x-pt-client': 'native' },
        payload: { email: a.email, password: f.phrase },
      });
    expect(login.statusCode).toBe(200);
    const s = NativeSession.parse(login.json().data),
      migration = await runConfiguration(f.run, 'application_migrator');
    const signup = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/signup',
      headers: { 'x-pt-client': 'native' },
      payload: { email: 'flow-one@example.invalid', password: f.phrase },
    });
    expect(signup.statusCode).toBe(202);
    const pending = (
      await f.owner.query(
        "SELECT id FROM app.users WHERE canonical_email='flow-one@example.invalid'",
      )
    ).rows[0]?.id as string;
    if (!pending) throw Error('Actual pending fixture missing');
    const bootstrap = await f.inject({
      method: 'GET',
      url: '/api/v1/auth/web/bootstrap',
      headers: { 'x-pt-web-request': '1', 'sec-fetch-site': 'same-origin' },
    });
    expect(bootstrap.statusCode).toBe(200);
    const pre = WebBootstrap.parse(bootstrap.json().data);
    const web = await f.wire(
      '/api/v1/auth/web/login',
      {
        cookie: cookieJar(bootstrap.headers['set-cookie']),
        origin: f.origin,
        'content-type': 'application/json',
        'x-csrf-token': pre.csrfToken,
      },
      JSON.stringify({
        email: a.email,
        password: f.phrase,
        expectedContextRevision: pre.contextRevision,
      }),
    );
    expect(web.status).toBe(200);
    const webSession = WebSession.parse(JSON.parse(web.body).data);
    const grant = await f.inject({
      method: 'POST',
      url: '/api/v1/auth/native/reauth',
      headers: {
        'x-pt-client': 'native',
        'x-pt-account-id': a.id,
        authorization: 'Bearer ' + s.accessSecret,
      },
      payload: {
        password: f.phrase,
        target: { action: 'logout_all', accountRevision: s.user.revision },
      },
    });
    expect(grant.statusCode).toBe(200);
    const nonces = (
      await f.owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')
    ).rows[0]?.n;
    const input = {
      expectedRunId: f.run.runId,
      expectedDeploymentId: migration.config.deploymentId,
      confirm: 'quarantine_restored_auth' as const,
    };
    await expect(
      quarantineRestoredAuth(migration.config, migration.credentials, {
        ...input,
        expectedRunId: randomUUID(),
      }),
    ).rejects.toThrow('target refused');
    await expect(
      quarantineRestoredAuth(migration.config, migration.credentials, input),
    ).rejects.toThrow('isolated');
    expect(
      (await f.owner.query('SELECT status FROM app.users WHERE id=$1', [a.id])).rows[0]?.status,
    ).toBe('active');
    expect(
      (
        await f.owner.query(
          "SELECT count(*)::int AS n FROM app.key_rotation_controls WHERE state='blocked'",
        )
      ).rows[0]?.n,
    ).toBe(0);
    const api = await loadConfiguration(f.env(), process.cwd());
    await f.app.close();
    await f.closeConnections();
    const result = await quarantineRestoredAuth(migration.config, migration.credentials, input);
    expect(result).toMatchObject({
      state: 'quarantined',
      ready: false,
      writersBlocked: true,
      reconciliationVerified: false,
    });
    expect(result.requiredBeforeActivation).toContain('independent_reconciliation');
    const owner = await connectRun(f.run, 'application_migrator');
    try {
      expect(
        (
          await owner.query('SELECT status,external_effects_enabled FROM app.users WHERE id=$1', [
            a.id,
          ])
        ).rows[0],
      ).toEqual({ status: 'suspended', external_effects_enabled: false });
      expect(
        (await owner.query('SELECT state FROM app.sessions WHERE id=$1', [s.session.id])).rows[0]
          ?.state,
      ).toBe('revoked');
      expect(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM app.session_tokens WHERE user_id=$1 AND state='current'",
            [a.id],
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (await owner.query('SELECT status FROM app.users WHERE id=$1', [pending])).rows[0]?.status,
      ).toBe('suspended');
      expect(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM app.auth_challenges WHERE code_digest IS NOT NULL OR candidate_password_phc IS NOT NULL',
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM app.account_message_deliveries WHERE payload_ciphertext IS NOT NULL',
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM app.preauth_contexts WHERE consumed_at IS NULL',
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM app.reauth_grants WHERE invalidated_at IS NULL',
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (await owner.query('SELECT count(*)::int AS n FROM app.crypto_nonce_reservations')).rows[0]
          ?.n,
      ).toBe(nonces);
      expect(
        (
          await owner.query(
            'SELECT count(*)::int AS n FROM app.browser_auth_contexts WHERE digest_key_id IS NOT NULL OR context_digest IS NOT NULL OR proof_erased_at IS NULL OR current_user_id IS NOT NULL OR current_session_id IS NOT NULL',
          )
        ).rows[0]?.n,
      ).toBe(0);
      expect(
        (
          await owner.query(
            'SELECT b.proof_erased_at IS NOT NULL AS erased,b.expires_at>clock_timestamp() AS originally_live FROM app.browser_auth_contexts b JOIN app.sessions s ON s.browser_context_id=b.id WHERE s.id=$1',
            [webSession.session.id],
          )
        ).rows[0],
      ).toEqual({ erased: true, originally_live: true });
      expect(
        (
          await owner.query(
            "SELECT count(*)::int AS n FROM app.key_rotation_controls WHERE state<>'blocked'",
          )
        ).rows[0]?.n,
      ).toBe(0);
    } finally {
      await owner.end();
    }
    const db = new Database(api.config, api.credentials);
    try {
      if (!api.keyring) throw Error('Owned keyring missing');
      let refused = false;
      try {
        await AuthCrypto.create(db, api.keyring);
      } catch {
        refused = true;
      }
      expect(refused).toBe(true);
    } finally {
      await db.close();
    }
    expect(
      (await quarantineRestoredAuth(migration.config, migration.credentials, input)).ready,
    ).toBe(false);
  } finally {
    await f.dispose();
  }
}, 180000);
