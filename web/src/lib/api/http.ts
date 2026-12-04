import { getAuth } from '~/lib/auth';
import type { ApiErrorCode, SeaApi } from './types';
import { ApiError } from './types';

const TIMEOUT = 15_000;

/** Adaptador real: habla con las Lambdas (ver el contrato en types.ts). */
export function createHttpApi(base: string): SeaApi {
  const root = base.replace(/\/+$/, '');

  async function call<T>(method: string, path: string, opts: { body?: unknown; auth?: boolean } = {}): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (opts.body !== undefined) headers['content-type'] = 'application/json';
    if (opts.auth) {
      const token = await (await getAuth()).idToken();
      if (!token) throw new ApiError('unauthorized', 401);
      headers.authorization = `Bearer ${token}`;
    }

    let res: Response;
    try {
      res = await fetch(root + path, {
        method,
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: AbortSignal.timeout(TIMEOUT),
      });
    } catch (e) {
      throw new ApiError('network', 0, (e as Error).message);
    }

    if (res.status === 204) return undefined as T;
    const data = (await res.json().catch(() => null)) as
      | (T & { error?: { code?: ApiErrorCode; message?: string; fields?: Record<string, string> } })
      | null;
    if (!res.ok) {
      const err = data?.error;
      const fallback: ApiErrorCode =
        res.status === 401 ? 'unauthorized' : res.status === 404 ? 'not_found' : res.status === 429 ? 'rate_limited' : res.status >= 500 ? 'internal' : 'validation';
      throw new ApiError(err?.code ?? fallback, res.status, err?.message, err?.fields);
    }
    return data as T;
  }

  const id = encodeURIComponent;

  return {
    mode: 'http',
    submitMember: (app) => call('POST', '/members', { body: app }),
    submitClub: (app) => call('POST', '/clubs', { body: app }),
    rsvp: (eventId) => call('POST', `/events/${id(eventId)}/rsvp`, { auth: true }),
    cancelRsvp: (eventId) => call('DELETE', `/events/${id(eventId)}/rsvp`, { auth: true }),
    getMe: () => call('GET', '/me', { auth: true }),
    saveClub: (clubId) => call('PUT', `/me/saved-clubs/${id(clubId)}`, { auth: true }),
    unsaveClub: (clubId) => call('DELETE', `/me/saved-clubs/${id(clubId)}`, { auth: true }),
  };
}
