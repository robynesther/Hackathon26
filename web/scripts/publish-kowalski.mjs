// TEMPORAL: publica una copia estática de la web en kowalski.page/SEA.
//
// Construye con base `/SEA` (datos y sesión de relleno, sin AWS), reescribe
// los enlaces escritos a mano como `/clubs` o `/entrar` para que cuelguen de
// `/SEA/`, marca las páginas como noindex y copia el resultado en
// `<portfolio>/public/SEA`. El código fuente no cambia.
//
// Uso (desde web/):  node scripts/publish-kowalski.mjs [ruta al repo del portfolio]
// Luego, en el portfolio: commit + push (Cloudflare Pages despliega solo).
// Para retirarlo: borrar `public/SEA` del portfolio y este script.

import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const BASE = '/SEA';
const SITE = 'https://kowalski.page';
const ROUTES = 'clubs|eventos|entrar|mi-sea|perfil|privacidad|unirme';

const webDir = resolve(import.meta.dirname, '..');
const portfolio = resolve(process.argv[2] ?? join(webDir, '../../kowalski page/main'));
if (!existsSync(join(portfolio, 'public'))) throw new Error(`No encuentro ${portfolio}/public`);

const out = mkdtempSync(join(tmpdir(), 'sea-kowalski-'));
execSync(`npx astro build --outDir "${out}"`, {
  cwd: webDir,
  stdio: 'inherit',
  env: { ...process.env, SEA_BASE: BASE, SEA_SITE: SITE },
});

const rewrite = (s, html) => {
  if (html) {
    // href="/…", src="/…", action="/…" → /SEA/…
    s = s.replace(/(\s(?:href|src|action)=")\/(?!\/|SEA\/)/g, `$1${BASE}/`);
    s = s.replace('<head>', '<head><meta name="robots" content="noindex">');
  }
  // Rutas de página en cadenas de JS: '/clubs', `/eventos/${slug}`…
  s = s.replace(new RegExp(`(["'\`])/(${ROUTES})(?=[/?#"'\`]|$)`, 'g'), `$1${BASE}/$2`);
  // location.href = '/' (cerrar sesión) → /SEA/
  s = s.replace(/(location\.(?:assign\(|replace\(|href=))(["'`])\/\2/g, `$1$2${BASE}/$2`);
  // ?next=/… y ?next=%2F…
  s = s.replace(/next=\/(?!SEA\/)/g, `next=${BASE}/`).replace(/next=%2F(?!SEA)/g, `next=%2FSEA%2F`);
  // URLs absolutas (canonical, JSON-LD, .ics) construidas con new URL('/…', site)
  s = s.replace(new RegExp(`${SITE}/(?!SEA(/|$))`, 'g'), `${SITE}${BASE}/`);
  return s;
};

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

for (const f of walk(out)) {
  const ext = f.slice(f.lastIndexOf('.'));
  if (!['.html', '.js', '.ics', '.xml', '.json'].includes(ext)) continue;
  const before = readFileSync(f, 'utf8');
  const after = rewrite(before, ext === '.html');
  if (after !== before) writeFileSync(f, after);
}

const dest = join(portfolio, 'public', 'SEA');
rmSync(dest, { recursive: true, force: true });
cpSync(out, dest, { recursive: true });
rmSync(out, { recursive: true, force: true });
console.log(`\nCopiado en ${dest}`);
