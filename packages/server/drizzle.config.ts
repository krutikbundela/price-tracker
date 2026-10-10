import { defineConfig } from 'drizzle-kit';
// Run from repository root; offline SQL generation only, no connection or push.
export default defineConfig({
  dialect: 'postgresql',
  schema: './packages/server/src/database/schema.ts',
  out: './packages/server/migrations',
  schemaFilter: ['app'],
});
