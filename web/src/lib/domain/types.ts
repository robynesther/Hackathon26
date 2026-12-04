/**
 * Modelo de dominio de SEA. Es la única definición de los datos: el
 * repositorio (mock hoy, DynamoDB mañana), las páginas y las islas de React
 * importan estos tipos y nada más.
 *
 * Fechas: siempre ISO 8601 en UTC (`2027-01-14T17:00:00Z`) más la zona del
 * evento (`Europe/Madrid`). Se formatean al mostrarlas, nunca se guardan ya
 * formateadas.
 */

export type ID = string;
export type ISODateTime = string;
export type TimeZone = 'Europe/Madrid' | 'Atlantic/Canary';

/** Marca los datos de relleno. La interfaz enseña la etiqueta «Ejemplo». */
export interface Sample {
  sample?: boolean;
}

export interface University extends Sample {
  id: ID;
  /** Sigla que se pinta en el póster: UC3M, UPM… */
  short: string;
  name: string;
  city: string;
  website?: string;
  /** Orden en el muro de la portada. */
  order: number;
}

export type ClubStatus = 'pending' | 'approved' | 'suspended';

export interface ClubLead {
  name: string;
  role: string;
}

export interface Club extends Sample {
  id: ID;
  slug: string;
  name: string;
  universityId: ID;
  /** Una frase: qué hace el club. */
  tagline: string;
  description: string;
  areas: string[];
  foundedYear?: number;
  leads: ClubLead[];
  /** Cómo se entra en el club (abierto, convocatoria…). */
  howToJoin: string;
  contactEmail: string;
  instagram?: string;
  linkedin?: string;
  website?: string;
  status: ClubStatus;
}

export type EventType = 'charla' | 'taller' | 'networking' | 'hackathon' | 'pitch' | 'visita';
export type EventStatus = 'draft' | 'published' | 'cancelled';
export type EventAudience = 'abierto' | 'universidad';

export interface SeaEvent extends Sample {
  id: ID;
  slug: string;
  title: string;
  type: EventType;
  /** Breve, una o dos frases. */
  summary: string;
  description: string;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
  timeZone: TimeZone;
  /** Lugar sin número de calle: campus, edificio, aula. */
  venue: string;
  city: string;
  online: boolean;
  /** Club organizador o `null` si lo organiza SEA. */
  clubId: ID | null;
  universityId: ID | null;
  audience: EventAudience;
  capacity?: number;
  /** Plazas ocupadas; solo el backend la conoce de verdad. */
  taken?: number;
  free: boolean;
  status: EventStatus;
}

/* --- Solicitudes (datos personales: nunca en el repo, solo en la BD) ---- */

export type MemberStatus = 'pending_email' | 'active' | 'rejected';

export interface MemberApplication {
  fullName: string;
  email: string;
  universityId: ID | 'otra';
  studies?: string;
  clubIds: ID[];
  /** Consentimiento RGPD: momento y versión del texto aceptado. */
  consentAt: ISODateTime;
  consentVersion: string;
}

export interface ClubApplication {
  clubName: string;
  universityId: ID | 'otra';
  universityOther?: string;
  leadName: string;
  leadEmail: string;
  members?: number;
  instagram?: string;
  website?: string;
  pitch: string;
  consentAt: ISODateTime;
  consentVersion: string;
}

export interface Member {
  id: ID;
  fullName: string;
  email: string;
  universityId: ID | 'otra';
  clubIds: ID[];
  savedClubIds: ID[];
  rsvpEventIds: ID[];
  status: MemberStatus;
}

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  charla: 'Charla',
  taller: 'Taller',
  networking: 'Networking',
  hackathon: 'Hackathon',
  pitch: 'Pitch',
  visita: 'Visita',
};

/* --- Perfil de socio: carta, puntos, colección --------------------------- */

export type Rarity = 'comun' | 'rara' | 'epica' | 'legendaria';
export type CollectibleKind = 'sede' | 'evento' | 'idea';
export type CardPattern = 'dots' | 'stripes' | 'grid' | 'checker' | 'rays' | 'waves';

/** Una carta del álbum de la temporada. El dibujo es tipográfico: sin fotos. */
export interface CollectibleCard {
  id: ID;
  /** Número en el álbum, de 1 a N. */
  n: number;
  name: string;
  kind: CollectibleKind;
  rarity: Rarity;
  /** Lo que se pinta grande en la carta (2–8 caracteres). */
  glyph: string;
  pattern: CardPattern;
  /** Una frase, con gracia. */
  line: string;
}

export type PointReason = 'asistencia' | 'ayuda' | 'organiza' | 'reto' | 'invita';

/** Puntos que da el equipo de SEA. El socio los ve; solo un admin los crea. */
export interface PointAward {
  id: ID;
  amount: number;
  reason: PointReason;
  /** Qué pasó, en una línea: «Viniste a la pitch night de UC3M». */
  note: string;
  /** Quién los dio: «Equipo SEA», «Club UPM». */
  by: string;
  at: ISODateTime;
}

export interface PlayerProfile extends Sample {
  memberId: ID;
  displayName: string;
  universityId: ID | 'otra';
  clubId: ID | null;
  /** Lo que hace en la red: «Socia», «Organiza», «Mentor». */
  role: string;
  memberSince: ISODateTime;
  memberNumber: number;
  interests: string[];
  /** Perfil de LinkedIn (https://www.linkedin.com/in/…). Lo enseña el QR del dorso de la carta. */
  linkedin?: string;
  eventsAttended: number;
  campusesVisited: number;
  points: PointAward[];
  /** Sobres sin abrir. Se ganan viniendo a eventos. */
  packs: number;
  /** id de carta → copias. */
  collection: Record<ID, number>;
}
