import type { MemberApplication } from '~/lib/domain/types';

/** Quien ha entrado. `id` es el `sub` de Cognito: no cambia aunque cambie el email. */
export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

export type AuthErrorCode =
  | 'bad_code'
  | 'expired_code'
  | 'too_many'
  | 'no_pending'
  | 'network'
  | 'unknown';

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'AuthError';
  }
}

/**
 * Resultado de confirmar un código. `signin_code_sent`: la cuenta se acaba de
 * activar y hace falta un segundo código para entrar.
 */
export type ConfirmResult = { done: true; user: AuthUser } | { done: false; reason: 'signin_code_sent' };

/** Entrada sin contraseña: email → código de 6 cifras → sesión. */
export interface AuthClient {
  readonly mode: 'cognito' | 'mock';
  /** Manda un código al email (o finge mandarlo si no hay cuenta). */
  startSignIn(email: string): Promise<void>;
  confirmCode(code: string): Promise<ConfirmResult>;
  resendCode(): Promise<void>;
  /** Email al que se mandó el último código, si hay uno pendiente. */
  pendingEmail(): string | null;
  /** Alta: crea la cuenta y manda el código de verificación. */
  signUp(app: Pick<MemberApplication, 'email' | 'fullName'>): Promise<void>;
  currentUser(): Promise<AuthUser | null>;
  idToken(): Promise<string | null>;
  signOut(): Promise<void>;
}

/**
 * `window.seaAuth`: lo mínimo para las islas que no son de cuenta (guardar
 * club, apuntarse a un evento). Lo instala `~/lib/auth/global`.
 */
export interface SeaAuthGlobal {
  mode: AuthClient['mode'];
  isSignedIn(): Promise<boolean>;
  /** `null` sin sesión. */
  getUser(): Promise<AuthUser | null>;
  isClubSaved(clubId: string): Promise<boolean>;
  /** Guarda o quita el club; devuelve el nuevo estado. */
  toggleSavedClub(clubId: string): Promise<boolean>;
  isGoing(eventId: string): Promise<boolean>;
  /**
   * Apunta al evento. Nunca lanza: `ok: false` con `message` listo para
   * enseñar; `status: 'waitlist'` si quedó en lista de espera.
   */
  rsvp(eventId: string): Promise<{ ok: boolean; status?: 'going' | 'waitlist'; message?: string }>;
  cancelRsvp(eventId: string): Promise<void>;
}

declare global {
  interface Window {
    seaAuth?: SeaAuthGlobal;
  }
  interface WindowEventMap {
    'sea:auth': CustomEvent<{ signedIn: boolean }>;
  }
}
