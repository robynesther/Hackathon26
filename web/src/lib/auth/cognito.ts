/**
 * Amazon Cognito sin contraseña (Amplify Auth v6).
 *
 * Requisitos del grupo de usuarios (los pone infra):
 * - Entrada por email (UsernameAttributes = email), plan Essentials o superior.
 * - Entrada sin contraseña con EMAIL_OTP activada (AllowedFirstAuthFactors
 *   incluye EMAIL_OTP) y verificación del alta por código de email.
 * - Cliente de app sin secreto con ALLOW_USER_AUTH y ALLOW_REFRESH_TOKEN_AUTH.
 * - PreventUserExistenceErrors = ENABLED (no revelar si un email tiene cuenta).
 * - Atributo `name` escribible por el cliente.
 */
import { Amplify } from 'aws-amplify';
import {
  autoSignIn,
  confirmSignIn,
  confirmSignUp,
  fetchAuthSession,
  fetchUserAttributes,
  getCurrentUser,
  resendSignUpCode,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import type { AuthClient, AuthErrorCode, AuthUser } from './types';
import { AuthError } from './types';
import { emitAuthChange } from './index';

interface Config {
  userPoolId: string;
  clientId: string;
  region?: string;
}

/** `ghost`: el email no tiene cuenta; fingimos el envío y ningún código vale. */
type Pending = { email: string; kind: 'signin' | 'signup' | 'ghost' };

const PENDING_KEY = 'sea:auth-pending';
const norm = (email: string) => email.trim().toLowerCase();

function toAuthError(e: unknown): AuthError {
  if (e instanceof AuthError) return e;
  const name = (e as { name?: string } | null)?.name ?? '';
  const map: Record<string, AuthErrorCode> = {
    CodeMismatchException: 'bad_code',
    ExpiredCodeException: 'expired_code',
    // Cognito responde así cuando la sesión de entrada (3 min) caduca o se agotan los intentos.
    NotAuthorizedException: 'expired_code',
    LimitExceededException: 'too_many',
    TooManyRequestsException: 'too_many',
    TooManyFailedAttemptsException: 'too_many',
    CodeDeliveryFailureException: 'unknown',
    NetworkError: 'network',
  };
  const code = map[name] ?? (typeof navigator !== 'undefined' && !navigator.onLine ? 'network' : 'unknown');
  return new AuthError(code, (e as Error | null)?.message);
}

export function createCognitoAuth(cfg: Config): AuthClient {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: cfg.userPoolId,
        userPoolClientId: cfg.clientId,
        loginWith: { email: true },
        signUpVerificationMethod: 'code',
      },
    },
  });

  // El reto de Amplify vive en memoria: lo pendiente solo sirve en esta pestaña.
  let pending: Pending | null = null;
  const setPending = (p: Pending | null) => {
    pending = p;
    try {
      if (p) sessionStorage.setItem(PENDING_KEY, p.email);
      else sessionStorage.removeItem(PENDING_KEY);
    } catch {
      /* modo privado: da igual */
    }
  };

  async function current(): Promise<AuthUser | null> {
    try {
      const { userId } = await getCurrentUser();
      const attrs = await fetchUserAttributes();
      return { id: userId, email: attrs.email ?? '', name: attrs.name };
    } catch {
      return null;
    }
  }

  async function begin(email: string): Promise<void> {
    // Amplify no deja empezar otra entrada con una sesión abierta.
    if (await current()) await signOut();
    try {
      const r = await signIn({ username: email, options: { authFlowType: 'USER_AUTH', preferredChallenge: 'EMAIL_OTP' } });
      switch (r.nextStep.signInStep) {
        case 'CONFIRM_SIGN_IN_WITH_EMAIL_CODE':
          setPending({ email, kind: 'signin' });
          return;
        case 'CONFIRM_SIGN_UP':
          await resendSignUpCode({ username: email });
          setPending({ email, kind: 'signup' });
          return;
        case 'DONE':
          setPending(null);
          emitAuthChange(true);
          return;
        default:
          throw new AuthError('unknown', `Paso de entrada inesperado: ${r.nextStep.signInStep}`);
      }
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === 'UserNotFoundException') {
        setPending({ email, kind: 'ghost' });
        return;
      }
      if (name === 'UserNotConfirmedException') {
        await resendSignUpCode({ username: email }).catch(() => undefined);
        setPending({ email, kind: 'signup' });
        return;
      }
      throw toAuthError(e);
    }
  }

  return {
    mode: 'cognito',

    async startSignIn(email) {
      await begin(norm(email));
    },

    async confirmCode(code) {
      if (!pending) throw new AuthError('no_pending');
      const p = pending;
      try {
        if (p.kind === 'ghost') throw new AuthError('bad_code');
        if (p.kind === 'signin') {
          const r = await confirmSignIn({ challengeResponse: code });
          if (!r.isSignedIn) throw new AuthError('unknown', `Paso inesperado: ${r.nextStep.signInStep}`);
        } else {
          const r = await confirmSignUp({ username: p.email, confirmationCode: code });
          if (r.nextStep.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
            const s = await autoSignIn();
            if (!s.isSignedIn) throw new AuthError('unknown');
          } else {
            // Cuenta activada desde /entrar (sin alta en esta pestaña): otro código para entrar.
            await begin(p.email);
            return { done: false, reason: 'signin_code_sent' };
          }
        }
      } catch (e) {
        throw toAuthError(e);
      }
      setPending(null);
      const user = await current();
      if (!user) throw new AuthError('unknown');
      emitAuthChange(true);
      return { done: true, user };
    },

    async resendCode() {
      if (!pending) throw new AuthError('no_pending');
      try {
        if (pending.kind === 'signup') await resendSignUpCode({ username: pending.email });
        else if (pending.kind === 'signin') await begin(pending.email);
      } catch (e) {
        throw toAuthError(e);
      }
    },

    pendingEmail() {
      return pending?.email ?? null;
    },

    async signUp(app) {
      const email = norm(app.email);
      if (await current()) await signOut();
      try {
        const r = await signUp({
          username: email,
          options: {
            userAttributes: { email, name: app.fullName.trim() },
            autoSignIn: { authFlowType: 'USER_AUTH' },
          },
        });
        if (r.nextStep.signUpStep === 'DONE') return begin(email);
        setPending({ email, kind: 'signup' });
      } catch (e) {
        // Ya tiene cuenta: le mandamos un código de entrada y la interfaz sigue igual.
        if ((e as { name?: string }).name === 'UsernameExistsException') return begin(email);
        throw toAuthError(e);
      }
    },

    currentUser: current,

    async idToken() {
      try {
        return (await fetchAuthSession()).tokens?.idToken?.toString() ?? null;
      } catch {
        return null;
      }
    },

    async signOut() {
      await signOut();
      setPending(null);
      emitAuthChange(false);
    },
  };
}
