/**
 * Lo que se calcula a partir del perfil: total de puntos, nivel de la carta,
 * media y sellos. Funciones puras; la interfaz solo pinta lo que devuelven.
 */
import type { PlayerProfile } from '~/lib/domain/types';
import { CATALOG } from '~/lib/collectibles/catalog';

export type Tier = 'bronce' | 'plata' | 'oro' | 'leyenda';

export const TIERS: { id: Tier; label: string; from: number }[] = [
  { id: 'bronce', label: 'Bronce', from: 0 },
  { id: 'plata', label: 'Plata', from: 100 },
  { id: 'oro', label: 'Oro', from: 250 },
  { id: 'leyenda', label: 'Leyenda', from: 500 },
];

export const totalPoints = (p: PlayerProfile) => p.points.reduce((s, a) => s + a.amount, 0);

export function tierOf(points: number) {
  let i = 0;
  while (i + 1 < TIERS.length && points >= TIERS[i + 1]!.from) i++;
  const current = TIERS[i]!;
  const next = TIERS[i + 1];
  const progress = next ? (points - current.from) / (next.from - current.from) : 1;
  return { current, next, progress, toNext: next ? next.from - points : 0 };
}

export const uniqueCards = (p: PlayerProfile) => CATALOG.filter((c) => (p.collection[c.id] ?? 0) > 0).length;

/** La «media» de la carta: sube con puntos y eventos, nunca pasa de 99. */
export const rating = (p: PlayerProfile) => Math.min(99, 50 + Math.floor(totalPoints(p) / 12) + p.eventsAttended);

export interface Stamp {
  id: string;
  label: string;
  /** Cómo se consigue, para el sello que aún no tienes. */
  how: string;
  earned: boolean;
}

export function stampsOf(p: PlayerProfile): Stamp[] {
  const pts = totalPoints(p);
  const cards = uniqueCards(p);
  return [
    { id: 'primer-evento', label: 'Primer evento', how: 'Ven a un evento', earned: p.eventsAttended >= 1 },
    { id: 'tres-campus', label: 'Tres campus', how: 'Ve a eventos en tres universidades', earned: p.campusesVisited >= 3 },
    { id: 'cien', label: '100 puntos', how: 'Llega a 100 puntos', earned: pts >= 100 },
    { id: 'organiza', label: 'Manos a la obra', how: 'Ayuda a montar un evento', earned: p.points.some((a) => a.reason === 'ayuda' || a.reason === 'organiza') },
    { id: 'coleccion', label: 'Medio álbum', how: `Consigue ${CATALOG.length / 2} cartas distintas`, earned: cards >= CATALOG.length / 2 },
    { id: 'album', label: 'Álbum lleno', how: `Consigue las ${CATALOG.length} cartas`, earned: cards >= CATALOG.length },
  ];
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
