import type { Club, EventType, ID, SeaEvent, University } from '~/lib/domain/types';

export interface EventQuery {
  /** Desde (incluida), ISO. Por defecto: ahora. */
  from?: string;
  to?: string;
  universityId?: ID;
  clubId?: ID;
  type?: EventType;
  limit?: number;
  /** Incluir cancelados (se muestran tachados). */
  includeCancelled?: boolean;
}

export interface ClubQuery {
  universityId?: ID;
  area?: string;
}

/**
 * Lectura del contenido público. Las páginas de Astro solo hablan con esta
 * interfaz; cambiar de datos de relleno a DynamoDB es cambiar el adaptador
 * que devuelve `getRepo()`, nada más.
 */
export interface Repository {
  listUniversities(): Promise<University[]>;
  getUniversity(id: ID): Promise<University | undefined>;
  listClubs(q?: ClubQuery): Promise<Club[]>;
  getClubBySlug(slug: string): Promise<Club | undefined>;
  getClub(id: ID): Promise<Club | undefined>;
  listEvents(q?: EventQuery): Promise<SeaEvent[]>;
  getEventBySlug(slug: string): Promise<SeaEvent | undefined>;
}
