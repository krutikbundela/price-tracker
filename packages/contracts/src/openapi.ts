import { z } from 'zod';
import { Id, Instant, Revision, Minor, Quantity, Currency } from './scalars.js';
import { Meta, Failure, Acknowledgement, MutationReceipt } from './protocol.js';
import { SignupInput, Flow, ResendInput, VerifyEmailInput, ProofStatusInput } from './auth.js';

export const openapi = {
  openapi: '3.1.1',
  info: { title: 'Price Tracker — foundation schemas', version: '0.1.0' },
  paths: {},
  components: {
    schemas: Object.fromEntries(
      Object.entries({
        Id,
        Instant,
        Revision,
        Minor,
        Quantity,
        Currency,
        Meta,
        Failure,
        SignupInput,
        Flow,
        ResendInput,
        VerifyEmailInput,
        ProofStatusInput,
        Acknowledgement,
        MutationReceipt,
      }).map(([name, schema]) => [
        name,
        z.toJSONSchema(schema, { target: 'draft-2020-12', unrepresentable: 'throw' }),
      ]),
    ),
  },
};
