/**
 * Enlaces y ficheros de calendario para los eventos: Google Calendar,
 * iCalendar (.ics, RFC 5545) y Google Maps. Funciones puras: sirven igual en
 * el servidor (feed .ics) que en una isla.
 */
import type { SeaEvent } from '~/lib/domain/types';

type CalEvent = Pick<
  SeaEvent,
  'id' | 'slug' | 'title' | 'summary' | 'description' | 'startsAt' | 'endsAt' | 'timeZone' | 'venue' | 'city' | 'online' | 'status'
>;

/** `2026-12-10T17:30:00Z` → `20261210T173000Z` (UTC, formato básico). */
export function icsDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** «Aula magna, Getafe»; sin repetir la ciudad si ya es el lugar. */
export function placeLine(e: Pick<SeaEvent, 'venue' | 'city' | 'online'>): string {
  if (e.online) return 'Online';
  return e.city && e.venue !== e.city ? `${e.venue}, ${e.city}` : e.venue;
}

/** Búsqueda en Google Maps del lugar del evento. */
export function mapsUrl(e: Pick<SeaEvent, 'venue' | 'city'>): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue}, ${e.city}`)}`;
}

/** Enlace «Añadir a Google Calendar» con la plantilla del evento rellena. */
export function googleCalendarUrl(e: CalEvent, pageUrl: string): string {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${icsDate(e.startsAt)}/${icsDate(e.endsAt)}`,
    details: `${e.summary}\n\n${pageUrl}`,
    location: placeLine(e),
    ctz: e.timeZone,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/* --- iCalendar ---------------------------------------------------------- */

/** Escapa un valor TEXT de iCalendar (RFC 5545 §3.3.11). */
function icsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const enc = new TextEncoder();

/**
 * Pliega una línea a 75 octetos (RFC 5545 §3.1): CRLF + un espacio. Cuenta
 * bytes UTF-8 y nunca parte un carácter.
 */
export function foldLine(line: string): string {
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    // La primera línea admite 75 octetos; las siguientes 74 + el espacio.
    const max = out.length === 0 ? 75 : 74;
    if (bytes + n > max) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export interface IcsOptions {
  /** Origen público del sitio, p. ej. `https://sea.example`. */
  site: string | URL;
  /** Nombre del calendario (X-WR-CALNAME). */
  name?: string;
  /** Momento de generación (DTSTAMP). Por defecto, ahora. */
  now?: Date;
}

function vevent(e: CalEvent, site: string | URL, stamp: string): string[] {
  const url = new URL(`/eventos/${e.slug}`, site).toString();
  const cancelled = e.status === 'cancelled';
  return [
    'BEGIN:VEVENT',
    `UID:${e.id}@sea`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDate(e.startsAt)}`,
    `DTEND:${icsDate(e.endsAt)}`,
    `SUMMARY:${icsText(cancelled ? `Cancelado: ${e.title}` : e.title)}`,
    `DESCRIPTION:${icsText(`${e.summary}\n\n${e.description}\n\n${url}`)}`,
    `LOCATION:${icsText(placeLine(e))}`,
    `URL:${url}`,
    `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
    'END:VEVENT',
  ];
}

/** Un VCALENDAR con uno o varios eventos, CRLF y líneas plegadas. */
export function buildIcs(events: CalEvent[], opts: IcsOptions): string {
  const stamp = icsDate(opts.now ?? new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SEA//Eventos//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(opts.name ?? 'Eventos SEA')}`,
    'X-WR-TIMEZONE:Europe/Madrid',
    ...events.flatMap((e) => vevent(e, opts.site, stamp)),
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

export const ICS_HEADERS = {
  'Content-Type': 'text/calendar; charset=utf-8',
  'Cache-Control': 'public, max-age=900',
} as const;
