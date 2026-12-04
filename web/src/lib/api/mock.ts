/**
 * SOLO DESARROLLO. API de mentira en localStorage con 600 ms de espera, para
 * probar formularios y Mi SEA sin backend. Usa la sesión de `getAuth()`.
 */
import type { Member } from '~/lib/domain/types';
import { getAuth } from '~/lib/auth';
import type { SeaApi } from './types';
import { ApiError } from './types';

const KEY = 'sea:mock-api';
const LATENCY = 600;

interface Store {
  members: Record<string, Member>;
  clubApplications: unknown[];
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Store>;
      return { members: s.members ?? {}, clubApplications: s.clubApplications ?? [] };
    }
  } catch {
    /* vacío */
  }
  return { members: {}, clubApplications: [] };
}
const write = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const wait = () => new Promise((r) => setTimeout(r, LATENCY));
/** Para probar el «Reintentar»: `localStorage.setItem('sea:mock-offline', '1')`. */
const offline = () => localStorage.getItem('sea:mock-offline') === '1';

export function createMockApi(): SeaApi {
  async function me(s: Store): Promise<Member> {
    const u = await (await getAuth()).currentUser();
    if (!u) throw new ApiError('unauthorized', 401);
    const m = (s.members[u.email] ??= {
      id: u.id,
      fullName: u.name ?? u.email.split('@')[0]!,
      email: u.email,
      universityId: 'otra',
      clubIds: [],
      savedClubIds: [],
      rsvpEventIds: [],
      status: 'active',
    });
    m.id = u.id;
    m.status = 'active';
    return m;
  }

  async function step<T>(fn: (s: Store) => Promise<T> | T): Promise<T> {
    await wait();
    if (offline()) throw new ApiError('network', 0, 'offline (mock)');
    const s = read();
    const r = await fn(s);
    write(s);
    return r;
  }

  const add = (list: string[], v: string) => (list.includes(v) ? list : [...list, v]);

  return {
    mode: 'mock',
    submitMember: (app) =>
      step((s) => {
        const email = app.email.trim().toLowerCase();
        const prev = s.members[email];
        s.members[email] = {
          id: prev?.id ?? `pending-${email}`,
          fullName: app.fullName,
          email,
          universityId: app.universityId,
          clubIds: app.clubIds,
          savedClubIds: prev?.savedClubIds ?? [],
          rsvpEventIds: prev?.rsvpEventIds ?? [],
          status: prev?.status ?? 'pending_email',
        };
      }),
    submitClub: (app) =>
      step((s) => {
        s.clubApplications.push({ ...app, receivedAt: new Date().toISOString() });
      }),
    rsvp: (eventId) =>
      step(async (s) => {
        const m = await me(s);
        m.rsvpEventIds = add(m.rsvpEventIds, eventId);
        return { eventId, status: 'going' as const };
      }),
    cancelRsvp: (eventId) =>
      step(async (s) => {
        const m = await me(s);
        m.rsvpEventIds = m.rsvpEventIds.filter((x) => x !== eventId);
      }),
    getMe: () => step(async (s) => structuredClone(await me(s))),
    saveClub: (clubId) =>
      step(async (s) => {
        const m = await me(s);
        m.savedClubIds = add(m.savedClubIds, clubId);
      }),
    unsaveClub: (clubId) =>
      step(async (s) => {
        const m = await me(s);
        m.savedClubIds = m.savedClubIds.filter((x) => x !== clubId);
      }),
  };
}
