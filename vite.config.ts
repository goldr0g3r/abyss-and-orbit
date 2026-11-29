import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward API calls to the Node backend (npm run server) during development.
    proxy: {
      '/api': `http://localhost:${process.env.API_PORT ?? 8787}`,
      '/rss.xml': `http://localhost:${process.env.API_PORT ?? 8787}`,
      '/sitemap.xml': `http://localhost:${process.env.API_PORT ?? 8787}`,
    },
  },
});
