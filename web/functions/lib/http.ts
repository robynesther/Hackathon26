/**
 * Lo mínimo de API Gateway HTTP API (payload 2.0) que usan los handlers.
 * Tipos propios para no depender de `@types/aws-lambda`.
 */

export interface HttpEvent {
  rawPath: string;
  routeKey: string;
  headers: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded: boolean;
  pathParameters?: Record<string, string | undefined>;
  requestContext: {
    requestId: string;
    http: { method: string; sourceIp: string; userAgent?: string };
    authorizer?: { jwt?: { claims: Record<string, string | number | boolean | string[]>; scopes?: string[] | null } };
  };
}

export interface HttpResult {
  statusCode: number;
  headers?: Record<string, string>;
  body?: string;
}

export type Handler = (event: HttpEvent) => Promise<HttpResult>;

/** Mismos códigos que `ApiErrorCode` en src/lib/api/types.ts (el contrato). */
export type ErrorCode = 'validation' | 'unauthorized' | 'not_found' | 'conflict' | 'full' | 'internal';

/** Error que el handler convierte en `{ error: { code, message } }`. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

export function json(statusCode: number, data: unknown): HttpResult {
  return { statusCode, headers: JSON_HEADERS, body: JSON.stringify(data) };
}

export function fail(err: HttpError): HttpResult {
  return json(err.status, { error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}) } });
}

export const noContent = (): HttpResult => ({ statusCode: 204, headers: { 'cache-control': 'no-store' } });

export const redirect = (location: string): HttpResult => ({
  statusCode: 303,
  headers: { location, 'cache-control': 'no-store' },
});

const MAX_BODY = 16 * 1024;

export interface Body {
  data: Record<string, unknown>;
  /** `application/x-www-form-urlencoded`: formulario clásico sin JavaScript. */
  form: boolean;
}

/** Campos que siempre son lista en un formulario (se repiten). */
const LIST_FIELDS = new Set(['clubIds']);

/** Lee el cuerpo (JSON o formulario). Devuelve un objeto plano o lanza 400. */
export function readBody(event: HttpEvent): Body {
  if (!event.body) throw new HttpError(400, 'validation', 'Falta el cuerpo de la petición.');
  const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  if (raw.length > MAX_BODY) throw new HttpError(413, 'validation', 'La petición es demasiado grande.');

  const type = (event.headers['content-type'] ?? '').toLowerCase();
  if (type.startsWith('application/x-www-form-urlencoded')) {
    const data: Record<string, unknown> = {};
    for (const [k, v] of new URLSearchParams(raw)) {
      if (LIST_FIELDS.has(k)) ((data[k] as string[] | undefined) ??= []).push(v);
      else data[k] = v;
    }
    return { data, form: true };
  }

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'validation', 'El cuerpo no es JSON válido.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'validation', 'El cuerpo debe ser un objeto JSON.');
  }
  return { data: data as Record<string, unknown>, form: false };
}

/**
 * Origen de la web para las redirecciones de los formularios sin JS:
 * `SEA_SITE_URL` (lo pone sst.config.ts con el dominio) o, si no hay
 * dominio (stages de prueba), la cabecera `Origin` del navegador.
 */
export function siteUrl(event: HttpEvent): string | undefined {
  const fixed = process.env.SEA_SITE_URL;
  if (fixed) return fixed.replace(/\/+$/, '');
  const origin = event.headers.origin;
  return origin && /^https?:\/\/[^/\s]+$/.test(origin) ? origin : undefined;
}

export function pathParam(event: HttpEvent, name: string): string {
  const v = event.pathParameters?.[name];
  if (!v || !/^[A-Za-z0-9_-]{1,80}$/.test(v)) throw new HttpError(404, 'not_found', 'No existe.');
  return v;
}

export interface Caller {
  sub: string;
  email: string;
  name?: string;
  groups: string[];
}

/**
 * Quién llama, a partir de los claims que ya validó el autorizador JWT de
 * API Gateway. Exige el ID token de Cognito (lleva `email`); el access token
 * no trae el correo.
 */
export function caller(event: HttpEvent): Caller {
  const claims = event.requestContext.authorizer?.jwt?.claims;
  if (!claims) throw new HttpError(401, 'unauthorized', 'Tienes que entrar para hacer esto.');
  const email = typeof claims.email === 'string' ? claims.email : '';
  if (!email) throw new HttpError(401, 'unauthorized', 'Usa el ID token de tu sesión para llamar a la API.');
  if (String(claims.email_verified) !== 'true') {
    throw new HttpError(401, 'unauthorized', 'Confirma tu correo antes de seguir.');
  }
  const name = typeof claims.name === 'string' ? claims.name : undefined;
  return { sub: String(claims.sub ?? ''), email: email.trim().toLowerCase(), name, groups: parseGroups(claims['cognito:groups']) };
}

/** API Gateway entrega los arrays de claims como `"[admin club_lead]"`. */
function parseGroups(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== 'string' || !raw) return [];
  return raw
    .replace(/^\[|\]$/g, '')
    .split(/[\s,]+/)
    .filter(Boolean);
}

/** Envuelve un handler: errores conocidos → JSON; el resto → 500 sin detalles. */
export function handler(fn: Handler): Handler {
  return async (event) => {
    try {
      return await fn(event);
    } catch (err) {
      if (err instanceof HttpError) return fail(err);
      console.error(JSON.stringify({ msg: 'unhandled', requestId: event.requestContext.requestId, route: event.routeKey, err: String(err) }));
      return fail(new HttpError(500, 'internal', 'Algo ha fallado. Inténtalo de nuevo en un rato.'));
    }
  };
}
