// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';

const ds = fileURLToPath(new URL('../design-system', import.meta.url));
const src = fileURLToPath(new URL('./src', import.meta.url));

// Solo en el despliegue con SST (`SEA_ADAPTER=sst`, lo pone sst.config.ts):
// adaptador `astro-sst` para S3 + CloudFront + Lambda. En local y en un
// `astro build` normal no hace falta ni tenerlo instalado. Ver DEPLOY.md.
const adapterPkg = 'astro-sst';
const adapter = process.env.SEA_ADAPTER === 'sst' ? (await import(adapterPkg)).default() : undefined;

// https://astro.build/config
export default defineConfig({
  site: 'https://sea.example',
  integrations: [react()],
  ...(adapter ? { adapter } : {}),
  prefetch: { prefetchAll: true },
  vite: {
    // El design system vive fuera de web/: una sola fuente para todas las webs de SEA.
    resolve: { alias: { '@ds': ds, '~': src } },
    server: { fs: { allow: ['..'] } },
  },
});
