import type { APIRoute } from 'astro';
import { getRepo } from '~/lib/repo';
import { buildIcs, ICS_HEADERS } from '~/lib/calendar-links';

/** Feed de todos los eventos que vienen (para suscribirse desde el calendario). */
export const GET: APIRoute = async ({ site, url }) => {
  const events = await getRepo().listEvents({ includeCancelled: true });
  const body = buildIcs(events, { site: site ?? url.origin, name: 'Eventos SEA' });
  return new Response(body, { headers: ICS_HEADERS });
};
