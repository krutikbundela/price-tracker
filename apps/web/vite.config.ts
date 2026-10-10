import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
for (const key of Object.keys(process.env))
  if (key.startsWith('VITE_') && !['VITE_PT_API_BASE_PATH', 'VITE_PT_RELEASE_ID'].includes(key))
    throw new Error('Unapproved public build setting');
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'foundation-graph',
      generateBundle() {
        const root = resolve(import.meta.dirname, '../..');
        mkdirSync(resolve(root, '.local'), { recursive: true });
        writeFileSync(
          resolve(root, '.local/web-build-graph.json'),
          JSON.stringify([...this.getModuleIds()].map((id) => relative(root, id))),
        );
      },
    },
  ],
  server: { host: '127.0.0.1' },
  build: { sourcemap: false },
});
