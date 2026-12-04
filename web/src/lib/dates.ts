import type { SeaEvent, TimeZone } from '~/lib/domain/types';

const LOCALE = 'es-ES';

const fmt = (tz: TimeZone, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: tz, ...o });

/** «14» */
export const dayNum = (iso: string, tz: TimeZone) => fmt(tz, { day: 'numeric' }).format(new Date(iso));
/** «ENE» */
export const monthShort = (iso: string, tz: TimeZone) =>
  fmt(tz, { month: 'short' }).format(new Date(iso)).replace('.', '').toUpperCase();
/** «jueves» */
export const weekday = (iso: string, tz: TimeZone) => fmt(tz, { weekday: 'long' }).format(new Date(iso));
/** «18:00» */
export const time = (iso: string, tz: TimeZone) => fmt(tz, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
/** «jueves, 14 de enero» */
export const longDate = (iso: string, tz: TimeZone) =>
  fmt(tz, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
/** «enero de 2027» */
export const monthYear = (iso: string, tz: TimeZone) => fmt(tz, { month: 'long', year: 'numeric' }).format(new Date(iso));

/** «18:00 – 20:00», con «hora canaria» cuando toca. */
export function timeRange(e: Pick<SeaEvent, 'startsAt' | 'endsAt' | 'timeZone'>): string {
  const r = `${time(e.startsAt, e.timeZone)} – ${time(e.endsAt, e.timeZone)}`;
  return e.timeZone === 'Atlantic/Canary' ? `${r} (hora canaria)` : r;
}

/** Plazas libres o `undefined` si no hay aforo. */
export function spotsLeft(e: Pick<SeaEvent, 'capacity' | 'taken'>): number | undefined {
  if (e.capacity == null) return undefined;
  return Math.max(0, e.capacity - (e.taken ?? 0));
}
