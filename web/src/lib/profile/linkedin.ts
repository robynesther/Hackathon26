/**
 * Enlace de LinkedIn del socio: acepta la URL entera, `linkedin.com/in/nombre`,
 * `in/nombre` o solo `nombre`, y devuelve siempre la forma canónica.
 */
const SLUG = /^[\p{L}\p{N}_-]{3,100}$/u;

/** URL canónica `https://www.linkedin.com/in/<slug>`, o `null` si no vale. */
export function linkedinUrl(v: string): string | null {
  const t = v.trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (!t) return null;
  const m =
    t.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.|www\.)?linkedin\.com\/in\/([^/]+)$/i) ??
    t.match(/^\/?in\/([^/]+)$/i) ??
    t.match(/^@?([^/.:\s]+)$/);
  const slug = m ? decodeURIComponentSafe(m[1]!) : '';
  return SLUG.test(slug) ? `https://www.linkedin.com/in/${encodeURIComponent(slug)}` : null;
}

/** Lo que se enseña: `linkedin.com/in/<slug>`. */
export const linkedinShort = (url: string) => decodeURIComponentSafe(url.replace(/^https:\/\/www\./, ''));

function decodeURIComponentSafe(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
