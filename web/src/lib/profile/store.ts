/**
 * Datos del perfil del socio. Las páginas solo usan `ProfileStore`; hoy lo
 * sirve un adaptador de ejemplo que guarda en el navegador, mañana una API
 * sobre DynamoDB.
 *
 * Lo que el socio NO puede hacer desde aquí: darse puntos o sobres. Eso lo
 * hacen los admins desde el panel de SEA y llega ya escrito en el perfil.
 */
import type { CollectibleCard, PlayerProfile } from '~/lib/domain/types';
import type { AuthUser } from '~/lib/auth/types';
import { rollPack } from '~/lib/collectibles/packs';

export interface ProfileStore {
  load(user: AuthUser): Promise<PlayerProfile>;
  setInterests(user: AuthUser, interests: string[]): Promise<PlayerProfile>;
  /** `null` lo quita. Llega ya normalizado (ver `linkedinUrl`). */
  setLinkedin(user: AuthUser, url: string | null): Promise<PlayerProfile>;
  /** Abre un sobre: lo descuenta y mete sus cartas en la colección. */
  openPack(user: AuthUser): Promise<{ profile: PlayerProfile; cards: CollectibleCard[] }>;
}

export const INTERESTS = [
  'Pitch', 'Producto', 'Finanzas', 'Marketing', 'Diseño', 'IA',
  'Deep tech', 'Hardware', 'Impacto social', 'Ventas', 'Datos', 'Legal',
] as const;

/** Nombre para la carta: el de la cuenta o, si no hay, el del email con mayúsculas. */
function nameOf(user: AuthUser): string {
  const raw = user.name?.trim() || user.email.split('@')[0]!.replace(/[._-]+/g, ' ').replace(/\d+/g, '').trim();
  return raw.replace(/(^|\s)(\p{L})/gu, (_, sp: string, c: string) => sp + c.toLocaleUpperCase('es')) || 'Socio';
}

const day = (d: string) => `${d}T18:00:00Z`;

function sampleProfile(user: AuthUser): PlayerProfile {
  return {
    sample: true,
    memberId: user.id,
    displayName: nameOf(user),
    universityId: 'uc3m',
    clubId: 'club-uc3m',
    role: 'Socio',
    memberSince: day('2025-10-08'),
    memberNumber: 42,
    interests: ['Pitch', 'Producto', 'IA'],
    eventsAttended: 7,
    campusesVisited: 3,
    points: [
      { id: 'p5', amount: 50, reason: 'asistencia', note: 'Viniste a la pitch night de otoño', by: 'Club UC3M', at: day('2026-11-20') },
      { id: 'p4', amount: 80, reason: 'ayuda', note: 'Ayudaste a montar el hackathon de UPM', by: 'Equipo SEA', at: day('2026-11-08') },
      { id: 'p3', amount: 100, reason: 'reto', note: 'Ganaste el reto de validación en UPV', by: 'Equipo SEA', at: day('2026-10-24') },
      { id: 'p2', amount: 30, reason: 'invita', note: 'Trajiste a dos amigos a un taller', by: 'Club UC3M', at: day('2026-10-15') },
      { id: 'p1', amount: 60, reason: 'asistencia', note: 'Tu primer evento en otro campus', by: 'Equipo SEA', at: day('2026-10-02') },
    ],
    packs: 3,
    collection: { uc3m: 1, charla: 2, taller: 1, mvp: 1, 'post-it': 1, pitch: 1, 'lata-fria': 1, pivot: 1, networking: 1 },
  };
}

const key = (id: string) => `sea:profile:${id}`;

function read(user: AuthUser): PlayerProfile {
  try {
    const raw = localStorage.getItem(key(user.id));
    if (raw) return { ...sampleProfile(user), ...JSON.parse(raw) } as PlayerProfile;
  } catch {
    /* perfil corrupto: se rehace */
  }
  return sampleProfile(user);
}

function write(p: PlayerProfile) {
  // Solo se guarda lo que el socio cambia; el resto viene del «servidor».
  const { interests, linkedin, packs, collection } = p;
  localStorage.setItem(key(p.memberId), JSON.stringify({ interests, linkedin, packs, collection }));
}

export function createSampleProfileStore(): ProfileStore {
  return {
    async load(user) {
      const p = read(user);
      // Solo en desarrollo: /perfil?sobres=10 te da sobres para probar la apertura.
      const url = new URL(location.href);
      const extra = import.meta.env.DEV ? Math.floor(Number(url.searchParams.get('sobres'))) : 0;
      if (!(extra > 0)) return p;
      url.searchParams.delete('sobres'); // que recargar no vuelva a sumar
      history.replaceState(history.state, '', url);
      const next = { ...p, packs: p.packs + extra };
      write(next);
      return next;
    },
    async setInterests(user, interests) {
      const p = { ...read(user), interests };
      write(p);
      return p;
    },
    async setLinkedin(user, url) {
      const p = { ...read(user), linkedin: url ?? undefined };
      write(p);
      return p;
    },
    async openPack(user) {
      const p = read(user);
      if (p.packs <= 0) throw new Error('no-packs');
      const cards = rollPack();
      const collection = { ...p.collection };
      for (const c of cards) collection[c.id] = (collection[c.id] ?? 0) + 1;
      const next = { ...p, packs: p.packs - 1, collection };
      write(next);
      return { profile: next, cards };
    },
  };
}

let store: ProfileStore | undefined;
export const getProfileStore = (): ProfileStore => (store ??= createSampleProfileStore());
