import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { BRAND } from './src/config/brand.js';

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Inject brand values from src/config/brand.js into index.html. */
const brandHtml = () => ({
  name: 'brand-html',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%BRAND_NAME%', escapeHtml(BRAND.name))
      .replaceAll('%BRAND_TAGLINE%', escapeHtml(BRAND.tagline))
      .replaceAll('%BRAND_DESCRIPTION%', escapeHtml(BRAND.description)),
});

export default defineConfig({
  plugins: [react(), tailwindcss(), brandHtml()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});
