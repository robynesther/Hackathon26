/**
 * SOLO DESARROLLO. Autenticación de mentira en localStorage para probar los
 * flujos sin Cognito. El código es siempre 123456 y la interfaz lo dice con
 * un aviso («Modo de prueba»). Nunca se usa si hay variables de Cognito.
 */
import type { AuthClient, AuthUser } from './types';
import { AuthError } from './types';
import { emitAuthChange } from './index';

export const MOCK_CODE = '123456';
const KEY = 'sea:mock-auth';
const LATENCY = 600;

interface Pending {
  email: string;
  kind: 'signin' | 'signup';
  name?: string;
}
interface Store {
  session: AuthUser | null;
  pending: Pending | null;
  users: Record<string, { id: string; name?: string }>;
}

const empty = (): Store => ({ session: null, pending: null, users: {} });

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...(JSON.parse(raw) as Store) } : empty();
  } catch {
    return empty();
  }
}
const write = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const wait = (ms = LATENCY) => new Promise((r) => setTimeout(r, ms));
const norm = (email: string) => email.trim().toLowerCase();
const newId = () => `mock-${Math.random().toString(36).slice(2, 10)}`;

export function createMockAuth(): AuthClient {
  if (typeof console !== 'undefined') console.info('[SEA] Autenticación de prueba: el código es %s', MOCK_CODE);

  return {
    mode: 'mock',

    async startSignIn(email) {
      await wait();
      const s = read();
      s.pending = { email: norm(email), kind: 'signin' };
      write(s);
    },

    async confirmCode(code) {
      await wait();
      const s = read();
      if (!s.pending) throw new AuthError('no_pending');
      if (code !== MOCK_CODE) throw new AuthError('bad_code');
      const { email, name } = s.pending;
      // En prueba cualquier email entra: se crea la cuenta al vuelo.
      const u = (s.users[email] ??= { id: newId(), name });
      if (name) u.name = name;
      s.session = { id: u.id, email, name: u.name };
      s.pending = null;
      write(s);
      emitAuthChange(true);
      return { done: true, user: s.session };
    },

    async resendCode() {
      await wait();
      if (!read().pending) throw new AuthError('no_pending');
    },

    pendingEmail() {
      return typeof localStorage === 'undefined' ? null : (read().pending?.email ?? null);
    },

    async signUp(app) {
      await wait();
      const s = read();
      const email = norm(app.email);
      s.pending = { email, kind: s.users[email] ? 'signin' : 'signup', name: app.fullName };
      write(s);
    },

    async currentUser() {
      return read().session;
    },

    async idToken() {
      const u = read().session;
      return u ? `mock.${btoa(JSON.stringify({ sub: u.id, email: u.email }))}.dev` : null;
    },

    async signOut() {
      await wait(200);
      const s = read();
      s.session = null;
      s.pending = null;
      write(s);
      emitAuthChange(false);
    },
  };
}
