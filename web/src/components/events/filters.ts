/**
 * Filtros de /eventos. El estado vive en la URL (`?uni=upm&tipo=taller`) para
 * poder compartirlo; esto lo leen igual la página (servidor) y la isla.
 */
import type { EventType, SeaEvent, TimeZone } from '~/lib/domain/types';
import { EVENT_TYPE_LABEL } from '~/lib/domain/types';

export interface EventFilters {
  /** id de universidad, o `sea` para lo que organiza la red. */
  uni?: string;
  /** slug del club. */
  club?: string;
  tipo?: EventType;
  semana?: boolean;
  /** Un día concreto, `YYYY-MM-DD` en hora de Madrid. */
  dia?: string;
}
export type EventsView = 'lista' | 'mes';

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABEL) as EventType[];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseFilters(sp: URLSearchParams): EventFilters {
  const f: EventFilters = {};
  const uni = sp.get('uni');
  if (uni) f.uni = uni;
  const club = sp.get('club');
  if (club) f.club = club;
  const tipo = sp.get('tipo');
  if (tipo && (EVENT_TYPES as string[]).includes(tipo)) f.tipo = tipo as EventType;
  if (sp.get('semana') === '1') f.semana = true;
  const dia = sp.get('dia');
  if (dia && DAY_RE.test(dia)) f.dia = dia;
  return f;
}

export const parseView = (sp: URLSearchParams): EventsView => (sp.get('vista') === 'mes' ? 'mes' : 'lista');

export function toQuery(f: EventFilters, view: EventsView = 'lista'): string {
  const sp = new URLSearchParams();
  if (f.uni) sp.set('uni', f.uni);
  if (f.club) sp.set('club', f.club);
  if (f.tipo) sp.set('tipo', f.tipo);
  if (f.semana) sp.set('semana', '1');
  if (f.dia) sp.set('dia', f.dia);
  if (view === 'mes') sp.set('vista', 'mes');
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const activeCount = (f: EventFilters): number =>
  [f.uni, f.club, f.tipo, f.semana, f.dia].filter(Boolean).length;

/* --- Fechas en la zona del evento -------------------------------------- */

const keyFmt = new Map<string, Intl.DateTimeFormat>();
/** `YYYY-MM-DD` de un instante en una zona horaria. */
export function dayKey(iso: string | Date, tz: TimeZone | string = 'Europe/Madrid'): string {
  let f = keyFmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    keyFmt.set(tz, f);
  }
  return f.format(typeof iso === 'string' ? new Date(iso) : iso);
}

const addDays = (key: string, n: number): string => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Lunes y domingo (`YYYY-MM-DD`) de la semana de `now`, hora de Madrid. */
export function weekRange(now: Date): [string, string] {
  const today = dayKey(now);
  const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = lunes
  const mon = addDays(today, -dow);
  return [mon, addDays(mon, 6)];
}

export function applyFilters(
  events: SeaEvent[],
  f: EventFilters,
  ctx: { now: Date; clubIdBySlug: Record<string, string> },
): SeaEvent[] {
  const [mon, sun] = f.semana ? weekRange(ctx.now) : ['', ''];
  const clubId = f.club ? ctx.clubIdBySlug[f.club] ?? '∅' : undefined;
  return events.filter((e) => {
    if (f.uni && (f.uni === 'sea' ? e.universityId !== null : e.universityId !== f.uni)) return false;
    if (clubId && e.clubId !== clubId) return false;
    if (f.tipo && e.type !== f.tipo) return false;
    const k = dayKey(e.startsAt, e.timeZone);
    if (f.semana && (k < mon || k > sun)) return false;
    if (f.dia && k !== f.dia) return false;
    return true;
  });
}

export interface MonthGroup {
  /** `YYYY-MM` */
  key: string;
  month: string;
  year: string;
  events: SeaEvent[];
}

const monthFmt = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', month: 'long' });
/** Agrupa por mes (hora de Madrid), en el orden en que llegan. */
export function groupByMonth(events: SeaEvent[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const e of events) {
    const key = dayKey(e.startsAt).slice(0, 7);
    let g = groups.find((x) => x.key === key);
    if (!g) {
      const m = monthFmt.format(new Date(e.startsAt));
      g = { key, month: m.charAt(0).toUpperCase() + m.slice(1), year: key.slice(0, 4), events: [] };
      groups.push(g);
    }
    g.events.push(e);
  }
  return groups;
}

export const countLabel = (n: number): string =>
  n === 0 ? 'Ningún evento' : n === 1 ? '1 evento' : `${n} eventos`;
