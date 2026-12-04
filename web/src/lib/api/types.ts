/**
 * Cliente de la API de SEA (escrituras y datos personales). Las lecturas
 * públicas van por `getRepo()`; esto es lo que necesita una sesión.
 *
 * ===========================================================================
 * CONTRATO HTTP (lo implementan las Lambdas; base = PUBLIC_API_URL, sin «/» final)
 * ===========================================================================
 * Todas las respuestas son JSON (`content-type: application/json`) salvo 204.
 * Fechas ISO 8601 UTC. CORS: permitir el origen del sitio, `authorization` y
 * `content-type`.
 *
 * Autenticación: `Authorization: Bearer <ID token de Cognito>` (JWT authorizer
 * de API Gateway con audience = client id). El email sale del claim `email`.
 * Rutas marcadas [auth]: 401 sin token válido.
 *
 * Error (cualquier 4xx/5xx):
 *   { "error": { "code": ApiErrorCode, "message": string,
 *                "fields"?: { [campo]: string } } }
 *   - 400 validation  → `fields` con el nombre del campo del JSON y el motivo.
 *   - 401 unauthorized · 404 not_found · 409 conflict · 409 full (sin plazas)
 *   - 429 rate_limited · 500 internal
 *
 * POST /members                       (público) → 202 { "ok": true }
 *   body MemberApplication: { fullName, email, universityId ('uc3m'|…|'otra'),
 *     studies?, clubIds: string[], consentAt, consentVersion }
 *   Guarda la solicitud (status pending_email). Idempotente por email: si ya
 *   existe responde 202 igual (no revela si el email tiene cuenta).
 *   La cuenta de Cognito la crea el navegador (signUp); el backend enlaza
 *   solicitud y cuenta por email.
 *
 * POST /clubs                         (público) → 202 { "ok": true }
 *   body ClubApplication: { clubName, universityId, universityOther?,
 *     leadName, leadEmail, members?, instagram?, website?, pitch (≤280),
 *     consentAt, consentVersion }
 *   Queda en revisión manual (Club.status = pending). Avisar al equipo.
 *
 *   Sin JavaScript, los dos formularios hacen POST clásico a la misma ruta con
 *   `application/x-www-form-urlencoded`: los mismos nombres de campo, `clubIds`
 *   repetido, `consent=on` (el backend pone `consentAt` = ahora) y `fax`
 *   (trampa para bots: si viene relleno, responder como si todo fuera bien y
 *   descartar). Responder 303 a `${SITE_URL}/unirme#ok-member` o
 *   `${SITE_URL}/unirme#ok-club` (con errores: 303 a `${SITE_URL}/unirme#error`).
 *   La página es estática: el mensaje sale por `:target`, sin JS.
 *   Con JSON también llega `fax` si un bot lo rellena: mismo trato.
 *
 * POST   /events/{eventId}/rsvp       [auth] → 200 { "eventId", "status": "going"|"waitlist" }
 *   Idempotente. 404 si el evento no existe, 409 full si no hay plazas ni lista.
 * DELETE /events/{eventId}/rsvp       [auth] → 204
 *   Idempotente.
 *
 * GET /me                             [auth] → 200 Member
 *   { id, fullName, email, universityId, clubIds, savedClubIds,
 *     rsvpEventIds, status }
 *   Si hay cuenta pero aún no hay registro (p. ej. alta a medias), crearlo
 *   con lo que haya en la solicitud o el token.
 *
 * PUT    /me/saved-clubs/{clubId}     [auth] → 204   (idempotente)
 * DELETE /me/saved-clubs/{clubId}     [auth] → 204   (idempotente)
 * ===========================================================================
 */
import type { ClubApplication, ID, Member, MemberApplication } from '~/lib/domain/types';

/** Versión del texto de /privacidad que acepta quien se apunta. Cambiarla al cambiar el texto. */
export const CONSENT_VERSION = 'privacidad-2026-12';

export type RsvpStatus = 'going' | 'waitlist';

export interface RsvpResult {
  eventId: ID;
  status: RsvpStatus;
}

export type ApiErrorCode =
  | 'validation'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'full'
  | 'rate_limited'
  | 'internal'
  /** Sin respuesta: sin red, CORS o tiempo agotado. Solo en el cliente. */
  | 'network';

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status: number,
    message?: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message ?? code);
    this.name = 'ApiError';
  }
}

export interface SeaApi {
  readonly mode: 'mock' | 'http';
  submitMember(app: MemberApplication): Promise<void>;
  submitClub(app: ClubApplication): Promise<void>;
  rsvp(eventId: ID): Promise<RsvpResult>;
  cancelRsvp(eventId: ID): Promise<void>;
  getMe(): Promise<Member>;
  saveClub(clubId: ID): Promise<void>;
  unsaveClub(clubId: ID): Promise<void>;
}
