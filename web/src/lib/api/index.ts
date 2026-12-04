import type { SeaApi } from './types';
import { createHttpApi } from './http';
import { createMockApi } from './mock';

export type { SeaApi, RsvpResult, RsvpStatus, ApiErrorCode } from './types';
export { ApiError, CONSENT_VERSION } from './types';

/** Base de la API (sin «/» final) o `undefined` en desarrollo. */
export const API_URL = ((import.meta.env.PUBLIC_API_URL as string | undefined) ?? '').replace(/\/+$/, '') || undefined;

let api: SeaApi | undefined;

/** HTTP si hay `PUBLIC_API_URL`; si no, la API de prueba en localStorage. */
export function getApi(): SeaApi {
  api ??= API_URL ? createHttpApi(API_URL) : createMockApi();
  return api;
}
