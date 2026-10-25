import SMTPConnection from 'nodemailer/lib/smtp-connection';
import { z } from 'zod';
import {
  Environment,
  readProtectedJson,
  type DeploymentConfig,
  type LoadedConfiguration,
} from '../../configuration.js';
import { canonicalEmail } from './identity.js';
import { AccountMailBody } from './crypto-body.js';
import { assertOutsideTransaction } from '../../database/connection.js';

export type AccountMailBody = z.infer<typeof AccountMailBody>;
export type MailOutcome = {
  outcome:
    | 'provider_accepted'
    | 'definite_non_submission'
    | 'temporary_rejection'
    | 'permanent_rejection'
    | 'uncertain';
  reason:
    | 'smtp_accepted'
    | 'not_submitted'
    | 'temporary_rejection'
    | 'recipient_rejected'
    | 'configuration_rejected'
    | 'deadline'
    | 'aborted';
  providerNotBefore?: Date;
};
export interface MailTransport {
  readonly kind: 'synthetic' | 'smtp';
  send(
    body: Readonly<AccountMailBody>,
    context: { signal: AbortSignal; timeoutMs: number },
  ): Promise<MailOutcome>;
}
const host = z
  .string()
  .min(1)
  .max(253)
  .refine((value) => {
    try {
      return canonicalEmail('smtp@' + value).canonical === 'smtp@' + value;
    } catch {
      return false;
    }
  });
const smtpSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    environment: Environment,
    deploymentId: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
    configRevision: z.int().positive(),
    enabled: z.boolean(),
    host,
    port: z.union([z.literal(465), z.literal(587)]),
    tlsMode: z.enum(['implicit', 'starttls']),
    sender: z.string().max(254),
    username: z
      .string()
      .min(1)
      .max(256)
      .regex(/^[\x21-\x7e]+$/),
    password: z.string().min(1).max(1024),
  })
  .refine((v) => (v.port === 465) === (v.tlsMode === 'implicit'));

// The injectable connection seam is used only by deterministic transport tests.
// Production composition remains capability-disabled; no client is created at import.
type Connection = Pick<
  SMTPConnection,
  'connect' | 'login' | 'send' | 'close' | 'secureConnection' | '_socket'
> & { on(event: 'error' | 'end', listener: (value?: unknown) => void): unknown };
type ConnectionFactory = (options: SMTPConnection.Options) => Connection;
export class SmtpMailTransport implements MailTransport {
  readonly kind = 'smtp' as const;
  #settings: z.infer<typeof smtpSchema>;
  #factory: ConnectionFactory;
  constructor(
    input: unknown,
    expected: Pick<DeploymentConfig, 'environment' | 'deploymentId' | 'configRevision' | 'role'>,
    factory: ConnectionFactory = (options) => new SMTPConnection(options),
  ) {
    try {
      const value = smtpSchema.parse(input),
        sender = canonicalEmail(value.sender);
      if (
        expected.role !== 'worker' ||
        value.environment !== expected.environment ||
        value.deploymentId !== expected.deploymentId ||
        value.configRevision !== expected.configRevision ||
        sender.address !== value.sender
      )
        throw new Error('Invalid SMTP controls');
      this.#settings = Object.freeze(value);
      this.#factory = factory;
    } catch {
      throw new Error('SMTP configuration unavailable');
    }
  }
  static async load(file: string, repository: string, loaded: LoadedConfiguration) {
    if (loaded.config.role !== 'worker' || loaded.flags.PT_AUTH_MAIL_ENABLED !== 'true')
      throw new Error('SMTP capability unavailable');
    const transport = new SmtpMailTransport(
      await readProtectedJson(file, repository),
      loaded.config,
    );
    if (!transport.#settings.enabled) throw new Error('SMTP capability unavailable');
    return transport;
  }
  async send(
    input: Readonly<AccountMailBody>,
    context: { signal: AbortSignal; timeoutMs: number },
  ): Promise<MailOutcome> {
    assertOutsideTransaction();
    const body = AccountMailBody.parse(input),
      settings = this.#settings;
    if (!settings.enabled || context.signal.aborted)
      return { outcome: 'definite_non_submission', reason: 'not_submitted' };
    if (!Number.isInteger(context.timeoutMs) || context.timeoutMs < 1 || context.timeoutMs > 20000)
      throw new Error('SMTP deadline unavailable');
    // Entirely bounded plain-text ASCII message; no attachment, file, URL, user
    // headers, template execution or library fetch path. Date is stable on retry.
    const subject =
      body.purpose === 'registration'
        ? 'Verify your Personal Price Tracker email'
        : 'Reset your Personal Price Tracker password';
    const senderDomain = settings.sender.slice(settings.sender.lastIndexOf('@') + 1);
    const raw = [
      'From: <' + settings.sender + '>',
      'To: <' + body.email + '>',
      'Subject: ' + subject,
      'Message-ID: <' + body.messageIdentity + '@' + senderDomain + '>',
      'Date: ' + new Date(new Date(body.expiresAt).getTime() - 600000).toUTCString(),
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=us-ascii',
      'Content-Transfer-Encoding: 7bit',
      '',
      'Your code is ' + body.code + '.',
      'It expires at ' + body.expiresAt + '. Only the latest requested code works.',
      'If you did not request this, ignore this message.',
      '',
    ].join('\r\n');
    if (Buffer.byteLength(raw) > 2048) throw new Error('SMTP message bound');
    return new Promise((resolve) => {
      let settled = false,
        submitted = false;
      const client = this.#factory({
        host: settings.host,
        port: settings.port,
        secure: settings.tlsMode === 'implicit',
        requireTLS: true,
        ignoreTLS: false,
        tls: { servername: settings.host, rejectUnauthorized: true, minVersion: 'TLSv1.2' },
        connectionTimeout: Math.min(5000, context.timeoutMs),
        greetingTimeout: Math.min(5000, context.timeoutMs),
        dnsTimeout: Math.min(5000, context.timeoutMs),
        socketTimeout: context.timeoutMs,
        logger: false,
        debug: false,
      });
      const finish = (outcome: MailOutcome) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        context.signal.removeEventListener('abort', abort);
        // close() also fences late DNS callbacks and detaches DATA streams. Destroy
        // the public socket explicitly so a half-open peer cannot outlive the deadline.
        const socket = client._socket;
        client.close();
        if (socket) socket.destroy();
        resolve(outcome);
      };
      const abort = () =>
        finish({ outcome: submitted ? 'uncertain' : 'definite_non_submission', reason: 'aborted' });
      const timer = setTimeout(
        () =>
          finish({
            outcome: submitted ? 'uncertain' : 'definite_non_submission',
            reason: 'deadline',
          }),
        context.timeoutMs,
      );
      context.signal.addEventListener('abort', abort, { once: true });
      const failure = (error: unknown) => {
        const code = z
            .object({ responseCode: z.int().optional(), code: z.string().max(80).optional() })
            .safeParse(error),
          reply = code.success ? code.data.responseCode : undefined;
        if (
          code.success &&
          code.data.code &&
          [
            'ERR_TLS_CERT_ALTNAME_INVALID',
            'CERT_HAS_EXPIRED',
            'DEPTH_ZERO_SELF_SIGNED_CERT',
            'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
            'ETLS',
            'EAUTH',
          ].includes(code.data.code)
        )
          finish({ outcome: 'permanent_rejection', reason: 'configuration_rejected' });
        else if (reply && reply >= 400 && reply < 500)
          finish({ outcome: 'temporary_rejection', reason: 'temporary_rejection' });
        else if (reply && reply >= 500 && reply < 600)
          finish({
            outcome: 'permanent_rejection',
            reason: submitted ? 'recipient_rejected' : 'configuration_rejected',
          });
        else
          finish({
            outcome: submitted ? 'uncertain' : 'definite_non_submission',
            reason: submitted ? 'deadline' : 'not_submitted',
          });
      };
      client.on('error', failure);
      client.on('end', () => {
        if (!settled)
          finish({
            outcome: submitted ? 'uncertain' : 'definite_non_submission',
            reason: submitted ? 'deadline' : 'not_submitted',
          });
      });
      if (context.signal.aborted) {
        abort();
        return;
      }
      try {
        client.connect((connectError) => {
          if (settled) return;
          if (connectError) {
            failure(connectError);
            return;
          }
          if (!client.secureConnection) {
            finish({ outcome: 'permanent_rejection', reason: 'configuration_rejected' });
            return;
          }
          client.login({ user: settings.username, pass: settings.password }, (error) => {
            if (settled) return;
            if (error) {
              failure(error);
              return;
            }
            submitted = true;
            client.send({ from: settings.sender, to: [body.email] }, raw, (sendError, info) => {
              if (settled) return;
              if (sendError) {
                failure(sendError);
                return;
              }
              if (
                info?.accepted.length === 1 &&
                info.accepted[0] === body.email &&
                info.rejected.length === 0
              )
                finish({ outcome: 'provider_accepted', reason: 'smtp_accepted' });
              else if (info?.accepted.length === 0 && info.rejected.includes(body.email))
                finish({ outcome: 'permanent_rejection', reason: 'recipient_rejected' });
              else finish({ outcome: 'uncertain', reason: 'deadline' });
            });
          });
        });
      } catch (error) {
        failure(error);
      }
    });
  }
  toJSON(): never {
    throw new Error('SMTP transport is not serializable');
  }
}
