import { Pool, type PoolClient } from 'pg';
import { DeploymentConfig, Credentials } from '../configuration.js';
import { verifyTarget, validateTarget } from './target.js';
import { AsyncLocalStorage } from 'node:async_hooks';

const transactionContext = new AsyncLocalStorage<boolean>();
export function assertOutsideTransaction(): void {
  if (transactionContext.getStore()) throw new Error('Independent operation required');
}

export interface Transaction {
  readonly client: PoolClient;
}
export class Database {
  private readonly transactions = new WeakSet<Transaction>();
  private readonly pool: Pool;
  private readonly leased = new Set<PoolClient>();
  private draining = false;
  constructor(
    readonly config: DeploymentConfig,
    private readonly credentials: Credentials,
  ) {
    DeploymentConfig.parse(config);
    Credentials.parse(credentials);
    validateTarget(config, credentials);
    if (
      !['api', 'worker'].includes(config.role) ||
      credentials.role !== config.role ||
      config.environment !== 'test' ||
      config.database.host !== '127.0.0.1'
    )
      throw new Error('Invalid runtime database role');
    this.pool = new Pool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: credentials.user,
      password: credentials.password,
      max: config.resources.poolMax,
      connectionTimeoutMillis: config.resources.acquireMs,
      idleTimeoutMillis: 1000,
      statement_timeout: config.resources.queryMs,
      query_timeout: config.resources.queryMs,
      application_name: 'pt-' + config.role,
    });
    this.pool.on('error', () => {
      /* idle errors are not secret-bearing log events */
    });
  }
  get counts() {
    return {
      total: this.pool.totalCount,
      idle: this.pool.idleCount,
      waiting: this.pool.waitingCount,
    };
  }
  async connection<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    if (this.draining) throw new Error('Database draining');
    const c = await this.pool.connect();
    this.leased.add(c);
    let discard = false;
    try {
      if (this.draining) throw new Error('Database draining');
      await verifyTarget(c, this.config, this.credentials);
      return await operation(c);
    } catch (error) {
      discard = true;
      throw error;
    } finally {
      if (this.leased.delete(c)) c.release(discard);
    }
  }
  async transaction<T>(operation: (transaction: Transaction) => Promise<T>): Promise<T> {
    return this.connection(async (client) =>
      transactionContext.run(true, async () => {
        await client.query('BEGIN');
        const transaction = Object.freeze({ client });
        this.transactions.add(transaction);
        try {
          const value = await operation(transaction);
          await client.query('COMMIT');
          return value;
        } catch (error) {
          await client.query('ROLLBACK').catch(() => undefined);
          throw error;
        } finally {
          this.transactions.delete(transaction);
        }
      }),
    );
  }
  assertTransaction(transaction: Transaction): void {
    if (!this.transactions.has(transaction)) throw new Error('Unowned or closed transaction');
  }
  async verify(): Promise<void> {
    await this.connection(async () => undefined);
  }
  async close(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const forced = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        for (const c of this.leased) {
          this.leased.delete(c);
          c.release(true);
        }
        resolve();
      }, this.config.resources.shutdownMs);
    });
    try {
      await Promise.race([this.pool.end(), forced]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
