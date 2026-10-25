import { z } from 'zod';
import { readProtectedJson, Environment, type DeploymentConfig } from '../../configuration.js';
import { canonicalEmail } from './identity.js';

const configuration = z.strictObject({
  schemaVersion: z.literal(1),
  environment: Environment,
  deploymentId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  configRevision: z.int().positive(),
  registrationEnabled: z.boolean(),
  registrationAllowlist: z.array(z.string().max(254)).max(256),
});
export class RegistrationPolicy {
  readonly enabled: boolean;
  #identities: Set<string>;
  #identity: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision'>;
  constructor(input: unknown) {
    try {
      const value = configuration.parse(input);
      const identities = value.registrationAllowlist.map(
        (email) => canonicalEmail(email).canonical,
      );
      if (
        new Set(identities).size !== identities.length ||
        (value.registrationEnabled && !identities.length)
      )
        throw new Error('Invalid registration controls');
      this.enabled = value.registrationEnabled;
      this.#identity = Object.freeze({
        environment: value.environment,
        deploymentId: value.deploymentId,
        configRevision: value.configRevision,
      });
      this.#identities = new Set(identities);
      Object.freeze(this);
    } catch {
      throw new Error('Registration controls unavailable');
    }
  }
  static async load(
    file: string,
    repository: string,
    expected: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision'>,
  ): Promise<RegistrationPolicy> {
    const policy = new RegistrationPolicy(await readProtectedJson(file, repository));
    if (!policy.matches(expected)) throw new Error('Registration controls unavailable');
    return policy;
  }
  matches(
    expected: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision'>,
  ): boolean {
    return (
      this.#identity.environment === expected.environment &&
      this.#identity.deploymentId === expected.deploymentId &&
      this.#identity.configRevision === expected.configRevision
    );
  }
  allows(canonical: string): boolean {
    return this.enabled && this.#identities.has(canonical);
  }
  toJSON(): never {
    throw new Error('Registration controls are not serializable');
  }
}
