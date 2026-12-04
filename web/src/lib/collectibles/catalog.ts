/**
 * Álbum de la temporada 26/27: 24 cartas. Las sedes son las universidades
 * reales de SEA; el resto son chorradas del mundo de montar cosas.
 */
import type { CollectibleCard, Rarity } from '~/lib/domain/types';

export const SEASON = '26/27';

export const RARITY_LABEL: Record<Rarity, string> = {
  comun: 'Común',
  rara: 'Rara',
  epica: 'Épica',
  legendaria: 'Legendaria',
};

/** Cuántos cuadrados lleva cada rareza en la esquina. */
export const RARITY_PIPS: Record<Rarity, number> = { comun: 1, rara: 2, epica: 3, legendaria: 4 };

export const RARITIES: Rarity[] = ['comun', 'rara', 'epica', 'legendaria'];

export const KIND_LABEL = { sede: 'Sede', evento: 'Evento', idea: 'Idea' } as const;

type Def = Omit<CollectibleCard, 'n' | 'id'> & { id?: string };

const defs: Def[] = [
  // Sedes
  { name: 'UC3M', kind: 'sede', rarity: 'rara', glyph: 'UC3M', pattern: 'grid', line: 'Getafe, Leganés y Colmenarejo. Tres campus, un club.' },
  { name: 'UPM', kind: 'sede', rarity: 'rara', glyph: 'UPM', pattern: 'rays', line: 'Aquí los prototipos se sueldan, no se dibujan.' },
  { name: 'UPV', kind: 'sede', rarity: 'rara', glyph: 'UPV', pattern: 'waves', line: 'La sede con playa. El demo day también.' },
  { name: 'UCJC', kind: 'sede', rarity: 'rara', glyph: 'UCJC', pattern: 'checker', line: 'Villafranca: donde el pitch se ensaya en voz alta.' },
  { name: 'Comillas', kind: 'sede', rarity: 'rara', glyph: 'ICAI', pattern: 'stripes', line: 'Ingeniería y negocio en el mismo pasillo.' },
  // Eventos
  { name: 'Charla', kind: 'evento', rarity: 'comun', glyph: 'BLA', pattern: 'dots', line: 'Cuarenta minutos de historia y veinte de preguntas buenas.' },
  { name: 'Taller', kind: 'evento', rarity: 'comun', glyph: 'DIY', pattern: 'grid', line: 'Sales con algo hecho, aunque sea feo.' },
  { name: 'Networking', kind: 'evento', rarity: 'comun', glyph: 'HOLA', pattern: 'dots', line: 'El arte de decir tu nombre y acordarte del suyo.' },
  { name: 'Hackathon', kind: 'evento', rarity: 'comun', glyph: '24H', pattern: 'checker', line: 'Una tarde, un equipo y demasiados cables.' },
  { name: 'Pitch', kind: 'evento', rarity: 'comun', glyph: '3MIN', pattern: 'rays', line: 'Tres minutos. El segundo ya es tarde.' },
  { name: 'Visita', kind: 'evento', rarity: 'comun', glyph: 'HQ', pattern: 'stripes', line: 'Ver por dentro una startup que ya factura.' },
  // Ideas
  { name: 'MVP', kind: 'idea', rarity: 'comun', glyph: 'MVP', pattern: 'grid', line: 'Lo justo para que alguien diga «lo quiero».' },
  { name: 'Runway', kind: 'idea', rarity: 'comun', glyph: '18M', pattern: 'stripes', line: 'Los meses que aguantas con lo que hay en el banco.' },
  { name: 'Bootstrap', kind: 'idea', rarity: 'comun', glyph: '0€', pattern: 'dots', line: 'Crecer sin inversores, con lo que vendes.' },
  { name: 'Pitch deck', kind: 'idea', rarity: 'comun', glyph: '10P', pattern: 'checker', line: 'Diez diapositivas. La sexta siempre es el mercado.' },
  { name: 'Lata fría', kind: 'idea', rarity: 'comun', glyph: 'PSST', pattern: 'waves', line: 'Combustible oficial de las 3 de la mañana.' },
  { name: 'Post-it', kind: 'idea', rarity: 'comun', glyph: 'NOTA', pattern: 'grid', line: 'Toda gran idea empezó en uno amarillo.' },
  { name: 'Pivot', kind: 'idea', rarity: 'rara', glyph: 'PVT', pattern: 'rays', line: 'Cambiar de plan sin cambiar de equipo.' },
  { name: 'Primera venta', kind: 'idea', rarity: 'rara', glyph: '1€', pattern: 'waves', line: 'Un euro de alguien que no es tu madre.' },
  { name: 'Demo day', kind: 'idea', rarity: 'epica', glyph: 'DEMO', pattern: 'stripes', line: 'El día en que todo falla menos tu demo.' },
  { name: 'Cofundadora', kind: 'idea', rarity: 'epica', glyph: 'CO', pattern: 'checker', line: 'La persona que se queda hasta las tres contigo.' },
  { name: 'Ronda semilla', kind: 'idea', rarity: 'epica', glyph: 'SEED', pattern: 'dots', line: 'El primer cheque. Y el primer susto.' },
  { name: 'Unicornio', kind: 'idea', rarity: 'legendaria', glyph: '1B', pattern: 'rays', line: 'Mil millones de valoración. Casi nadie lo ha visto.' },
  { name: 'Hazlo como SEA', kind: 'idea', rarity: 'legendaria', glyph: 'SEA', pattern: 'grid', line: 'La carta que no se cambia por nada.' },
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const CATALOG: CollectibleCard[] = defs.map((d, i) => ({ ...d, id: d.id ?? slug(d.name), n: i + 1 }));

export const CARD_BY_ID: Record<string, CollectibleCard> = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

export const cardNumber = (c: CollectibleCard) => `${String(c.n).padStart(2, '0')}/${CATALOG.length}`;
