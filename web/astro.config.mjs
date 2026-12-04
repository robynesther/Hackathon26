// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';

const ds = fileURLToPath(new URL('../design-system', import.meta.url));
const src = fileURLToPath(new URL('./src', import.meta.url));

// https://astro.build/config
export default defineConfig({
  site: 'https://sea.example',
  integrations: [react()],
  prefetch: { prefetchAll: true },
  vite: {
    // El design system vive fuera de web/: una sola fuente para todas las webs de SEA.
    resolve: { alias: { '@ds': ds, '~': src } },
    server: { fs: { allow: ['..'] } },
  },
});
