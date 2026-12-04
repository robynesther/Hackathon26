/**
 * Claves de la tabla única de SEA (DynamoDB). Lo usan el adaptador de la web
 * (`src/lib/repo/dynamo.ts`), las Lambdas (`functions/*`) y el seed
 * (`infra/seed.ts`). El diseño completo está en `infra/data-model.md`.
 *
 * Sin dependencias: se importa igual desde Astro, desde Lambda y desde Node.
 */

export const GSI1 = 'gsi1';
export const GSI2 = 'gsi2';

/** Atributos de clave que no forman parte del dominio. */
export const KEY_ATTRS = ['pk', 'sk', 'gsi1pk', 'gsi1sk', 'gsi2pk', 'gsi2sk', 'entity', 'expiresAt'] as const;

export type ItemType = 'University' | 'Club' | 'Event' | 'Member' | 'ClubApplication' | 'RSVP' | 'SavedClub';

const pad = (n: number, width = 4) => String(Math.max(0, Math.trunc(n))).padStart(width, '0');

/** Correo normalizado: la identidad del socio en la tabla. */
export const normEmail = (email: string) => email.trim().toLowerCase();

export const keys = {
  university: (id: string, order: number) => ({
    pk: `UNI#${id}`,
    sk: 'UNI',
    gsi1pk: 'UNIS',
    gsi1sk: `${pad(order)}#${id}`,
    entity: 'University' as const,
  }),
  universityPk: (id: string) => ({ pk: `UNI#${id}`, sk: 'UNI' }),

  club: (id: string, slug: string, status: string, universityId: string) => ({
    pk: `CLUB#${id}`,
    sk: 'CLUB',
    gsi1pk: `CLUBS#${status}`,
    gsi1sk: `${universityId}#${id}`,
    gsi2pk: `CLUBSLUG#${slug}`,
    gsi2sk: 'CLUB',
    entity: 'Club' as const,
  }),
  clubPk: (id: string) => ({ pk: `CLUB#${id}`, sk: 'CLUB' }),
  clubsByStatus: (status: string) => `CLUBS#${status}`,
  clubSlug: (slug: string) => `CLUBSLUG#${slug}`,

  /** `gsi1sk` es `endsAt`: «próximos» = los que aún no han terminado. */
  event: (id: string, slug: string, status: string, endsAt: string) => ({
    pk: `EVENT#${id}`,
    sk: 'EVENT',
    gsi1pk: `EVENTS#${status}`,
    gsi1sk: `${endsAt}#${id}`,
    gsi2pk: `EVENTSLUG#${slug}`,
    gsi2sk: 'EVENT',
    entity: 'Event' as const,
  }),
  eventPk: (id: string) => ({ pk: `EVENT#${id}`, sk: 'EVENT' }),
  eventsByStatus: (status: string) => `EVENTS#${status}`,
  eventSlug: (slug: string) => `EVENTSLUG#${slug}`,

  memberPk: (email: string) => `MEMBER#${normEmail(email)}`,
  member: (email: string, status: string, createdAt: string) => ({
    pk: `MEMBER#${normEmail(email)}`,
    sk: 'PROFILE',
    gsi1pk: `MEMBERS#${status}`,
    gsi1sk: createdAt,
    entity: 'Member' as const,
  }),

  savedClub: (email: string, clubId: string) => ({
    pk: `MEMBER#${normEmail(email)}`,
    sk: `SAVED#${clubId}`,
    entity: 'SavedClub' as const,
  }),

  rsvp: (email: string, eventId: string) => ({
    pk: `MEMBER#${normEmail(email)}`,
    sk: `RSVP#${eventId}`,
    gsi1pk: `EVENT#${eventId}#RSVPS`,
    gsi1sk: normEmail(email),
    entity: 'RSVP' as const,
  }),

  clubApplication: (id: string, status: string, createdAt: string) => ({
    pk: `CLUBAPP#${id}`,
    sk: 'CLUBAPP',
    gsi1pk: `CLUBAPPS#${status}`,
    gsi1sk: createdAt,
    entity: 'ClubApplication' as const,
  }),
};

/** RGPD: una solicitud de club rechazada se borra sola a los 90 días. */
export const REJECTED_RETENTION_DAYS = 90;

/** Valor del atributo TTL `expiresAt` (segundos epoch) para un rechazo hecho en `now`. */
export function rejectedExpiresAt(now: Date = new Date()): number {
  return Math.floor(now.getTime() / 1000) + REJECTED_RETENTION_DAYS * 24 * 60 * 60;
}

/** Quita las claves de la tabla y devuelve el objeto de dominio. */
export function stripKeys<T>(item: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...item };
  for (const k of KEY_ATTRS) delete out[k];
  return out as T;
}
