import { validateEnvironment } from '@price-tracker/server';
export async function seedDevelopment(
  profile: string,
  environment: Record<string, string | undefined>,
): Promise<never> {
  if (!/^[a-z][a-z0-9_]{0,79}$/.test(profile)) throw new Error('Invalid development seed profile');
  const flags = validateEnvironment(environment);
  if (flags.PT_ENVIRONMENT !== 'development' || flags.PT_PROCESS_ROLE !== 'application_migrator')
    throw new Error('Development seed target refused');
  // No feature-owned profile/schema exists. No target is accepted and no resource is constructed.
  throw new Error('Development seed profile unavailable; no database was mutated');
}
