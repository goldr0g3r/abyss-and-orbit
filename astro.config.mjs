import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const API = `http://localhost:${process.env.API_PORT ?? 8787}`;

export default defineConfig({
  // Absolute URLs in canonical tags, Open Graph, RSS and the sitemap.
  site: process.env.SITE_URL || 'http://localhost:8787',
  output: 'static',
  // The server builds into a temp folder and swaps it in, so the live site never half-updates.
  outDir: process.env.ASTRO_OUT_DIR || './dist',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [react()],
  server: { port: 5173 },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    // Dev only: forward API calls to the Node backend (npm run server).
    server: { proxy: { '/api': API } },
  },
});
