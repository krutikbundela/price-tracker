import { mergeConfig } from 'vite';
import { resolve } from 'node:path';
import production from './vite.config.js';
export default mergeConfig(production, {
  build: {
    outDir: 'dist-auth-harness',
    rollupOptions: { input: resolve(import.meta.dirname, 'auth-harness.html') },
  },
});
