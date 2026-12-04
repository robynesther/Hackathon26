import { errors as E } from './copy';

export type Errors<K extends string> = Partial<Record<K, string>>;

export const PITCH_MAX = 280;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface StudentValues {
  fullName: string;
  email: string;
  universityId: string;
  studies: string;
  clubIds: string[];
  unsure: boolean;
  consent: boolean;
}
export type StudentField = 'fullName' | 'email' | 'universityId' | 'consent';

export interface ClubValues {
  clubName: string;
  universityId: string;
  universityOther: string;
  leadName: string;
  leadEmail: string;
  members: string;
  instagram: string;
  website: string;
  pitch: string;
  consent: boolean;
}
export type ClubField =
  | 'clubName'
  | 'universityId'
  | 'universityOther'
  | 'leadName'
  | 'leadEmail'
  | 'members'
  | 'instagram'
  | 'website'
  | 'pitch'
  | 'consent';

function email(v: string): string | undefined {
  const t = v.trim();
  if (!t) return E.email;
  if (!EMAIL.test(t)) return E.emailBad;
}

function name(v: string, empty: string): string | undefined {
  const t = v.trim();
  if (!t) return empty;
  if (t.length < 2) return E.fullNameShort;
}

export function validateStudent(v: StudentValues): Errors<StudentField> {
  const e: Errors<StudentField> = {};
  e.fullName = name(v.fullName, E.fullName);
  e.email = email(v.email);
  if (!v.universityId) e.universityId = E.university;
  if (!v.consent) e.consent = E.consent;
  return prune(e);
}

/** `@club`, `club` o un enlace de instagram.com → usuario sin @, o `null` si no vale. */
export function instagramHandle(v: string): string | null {
  const t = v.trim();
  const m = t.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:\?.*)?$/) ?? t.match(/^@?([A-Za-z0-9._]{1,30})$/);
  return m ? m[1]! : null;
}

/** Añade https:// si falta; `null` si no parece una web. */
export function normalizeUrl(v: string): string | null {
  const t = v.trim();
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes('.') ? u.toString() : null;
  } catch {
    return null;
  }
}

export function validateClub(v: ClubValues): Errors<ClubField> {
  const e: Errors<ClubField> = {};
  if (!v.clubName.trim()) e.clubName = E.clubName;
  if (!v.universityId) e.universityId = E.university;
  if (v.universityId === 'otra' && !v.universityOther.trim()) e.universityOther = E.clubUniOther;
  e.leadName = name(v.leadName, E.leadName);
  e.leadEmail = email(v.leadEmail);
  if (v.members.trim() && !/^\d{1,5}$/.test(v.members.trim())) e.members = E.members;
  if (v.instagram.trim() && !instagramHandle(v.instagram)) e.instagram = E.instagram;
  if (v.website.trim() && !normalizeUrl(v.website)) e.website = E.website;
  const p = v.pitch.trim();
  if (!p) e.pitch = E.pitch;
  else if (p.length > PITCH_MAX) e.pitch = E.pitchLong(p.length - PITCH_MAX);
  if (!v.consent) e.consent = E.consent;
  return prune(e);
}

function prune<T extends Record<string, string | undefined>>(e: T): T {
  for (const k of Object.keys(e)) if (!e[k]) delete e[k];
  return e;
}
