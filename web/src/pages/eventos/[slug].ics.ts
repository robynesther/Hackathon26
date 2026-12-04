import type { APIRoute, GetStaticPaths } from 'astro';
import { getRepo } from '~/lib/repo';
import { buildIcs, ICS_HEADERS } from '~/lib/calendar-links';

export const getStaticPaths = (async () => {
  const events = await getRepo().listEvents({ from: '1970-01-01T00:00:00Z', includeCancelled: true });
  return events.map((e) => ({ params: { slug: e.slug } }));
}) satisfies GetStaticPaths;

/** Un solo evento en .ics: «Añadir al calendario» para Apple, Outlook… */
export const GET: APIRoute = async ({ params, site, url }) => {
  const e = params.slug ? await getRepo().getEventBySlug(params.slug) : undefined;
  if (!e || e.status === 'draft') return new Response('No encontrado', { status: 404 });
  const body = buildIcs([e], { site: site ?? url.origin, name: e.title });
  return new Response(body, {
    headers: { ...ICS_HEADERS, 'Content-Disposition': `attachment; filename="${e.slug}.ics"` },
  });
};
