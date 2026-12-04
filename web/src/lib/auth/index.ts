import type { AuthClient } from './types';

export type { AuthClient, AuthUser, AuthErrorCode, ConfirmResult, SeaAuthGlobal } from './types';
export { AuthError } from './types';

const env = import.meta.env;
const userPoolId = env.PUBLIC_COGNITO_USER_POOL_ID as string | undefined;
const clientId = env.PUBLIC_COGNITO_CLIENT_ID as string | undefined;
const region = env.PUBLIC_AWS_REGION as string | undefined;

/**
 * `cognito` cuando el despliegue define las variables públicas de Cognito;
 * si no, `mock` (desarrollo). Se decide al compilar: el HTML del servidor y
 * la isla coinciden.
 */
export const authMode: AuthClient['mode'] = userPoolId && clientId ? 'cognito' : 'mock';

let client: Promise<AuthClient> | undefined;

/**
 * El cliente de autenticación. Se carga bajo demanda: Amplify solo viaja al
 * navegador cuando una isla lo pide.
 */
export function getAuth(): Promise<AuthClient> {
  client ??=
    authMode === 'cognito'
      ? import('./cognito').then((m) => m.createCognitoAuth({ userPoolId: userPoolId!, clientId: clientId!, region }))
      : import('./mock').then((m) => m.createMockAuth());
  return client;
}

/** Avisa al resto de islas de que la sesión ha cambiado. */
export function emitAuthChange(signedIn: boolean): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sea:auth', { detail: { signedIn } }));
}

/** `next` solo si es una ruta de este sitio (evita redirecciones abiertas). */
export function safeNext(raw: string | null | undefined, fallback = '/mi-sea'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  return raw;
}
