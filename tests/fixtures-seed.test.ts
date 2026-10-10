import { test, expect } from 'vitest';
import { foundationFixture } from '@price-tracker/test-support/portable';
import { Minor, Revision, Id, Instant } from '@price-tracker/contracts';
import { seedDevelopment } from '../scripts/database/seed.js';
test('foundation fixtures are deterministic, independent and visibly synthetic', () => {
  const fixture = foundationFixture();
  expect(fixture).toEqual(foundationFixture());
  expect(fixture.provenance.productionUse).toBe(false);
  expect(fixture.provenance.kind).toBe('synthetic');
  expect(Minor.safeParse(fixture.values.minor).success).toBe(fixture.expected.minorAccepted);
  expect(Revision.safeParse(fixture.values.revision).success).toBe(
    fixture.expected.revisionAccepted,
  );
  expect(Minor.safeParse(fixture.expected.minorAboveLimit).success).toBe(false);
  expect(Revision.safeParse(fixture.expected.revisionAboveLimit).success).toBe(false);
  expect(Id.parse(fixture.id)).toBe(fixture.id);
  expect(Instant.parse(fixture.at)).toBe(fixture.at);
  fixture.values.minor = '0';
  expect(foundationFixture().values.minor).toBe('900719925474');
});
test('seed refuses every unimplemented profile and unsafe/missing target before resource construction', async () => {
  const env = {
    PT_ENVIRONMENT: 'development',
    PT_DEPLOYMENT_ID: 'p01-development',
    PT_RELEASE_ID: 'foundation-1',
    PT_PROCESS_ROLE: 'application_migrator',
    PT_CONFIG_FILE: 'C:/protected/config.json',
    PT_DATABASE_CREDENTIALS_FILE: 'C:/protected/credentials.json',
  };
  for (const mode of ['production', 'staging', 'recovery', 'test'])
    await expect(seedDevelopment('foundation', { ...env, PT_ENVIRONMENT: mode })).rejects.toThrow(
      'target refused',
    );
  await expect(seedDevelopment('foundation', {})).rejects.toThrow();
  await expect(seedDevelopment('foundation', { ...env, PT_PROCESS_ROLE: 'api' })).rejects.toThrow(
    'target refused',
  );
  await expect(seedDevelopment('unknown', env)).rejects.toThrow('profile unavailable');
  await expect(seedDevelopment('../unsafe', env)).rejects.toThrow('Invalid');
});
