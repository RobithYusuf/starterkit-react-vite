import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3002,
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change less often than the app. Separate files let returning
        // visitors keep them cached after a deployment.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: 'forms', test: /node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/ },
            {
              name: 'data',
              test: /node_modules[\\/](@refinedev|@tanstack|axios|lodash|lodash-es|qs|papaparse)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    server: {
      deps: {
        // Otherwise it loads the CommonJS build of react-router next to the ESM
        // build used by the app, and the two do not share a router context.
        inline: ['@refinedev/react-router'],
      },
    },
  },
});
