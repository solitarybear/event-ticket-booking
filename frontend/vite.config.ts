/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';

// The landing page is a static file in public/welcome/; serve its folder URL instead of the SPA fallback.
const welcomeIndex: Plugin = {
  name: 'welcome-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const r = req as { url?: string };
      if (r.url === '/welcome' || r.url === '/welcome/') r.url = '/welcome/index.html';
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), welcomeIndex],
  // In development, /api is forwarded to the backend so the browser sees one origin.
  server: { proxy: { '/api': 'http://localhost:4000' } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: { include: ['src/**/*.{ts,tsx}'], exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'] },
  },
});
