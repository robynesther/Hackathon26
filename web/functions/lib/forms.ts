import { HttpError, json, redirect, readBody, siteUrl, type HttpEvent, type HttpResult } from './http';
import { isBot } from './validate';

/**
 * Los dos formularios públicos aceptan JSON (con JS) y POST clásico (sin JS).
 * Con JSON: 202 `{ ok: true }` o 400 con `fields`. Sin JS: 303 a /unirme con
 * `?ok=…` o `?error=1` (contrato en src/lib/api/types.ts).
 */
export async function publicForm(
  event: HttpEvent,
  kind: 'member' | 'club',
  save: (data: Record<string, unknown>, form: boolean) => Promise<void>,
): Promise<HttpResult> {
  const { data, form } = readBody(event);
  const site = form ? siteUrl(event) : undefined;
  const done = () => (site ? redirect(`${site}/unirme?ok=${kind}`) : json(202, { ok: true }));

  // Bots: se responde como si todo fuera bien y no se guarda nada.
  if (isBot(data)) return done();

  try {
    await save(data, form);
  } catch (err) {
    if (site && err instanceof HttpError && err.code === 'validation') {
      return redirect(`${site}/unirme?${kind === 'club' ? 'club=1&' : ''}error=1`);
    }
    throw err;
  }
  return done();
}
