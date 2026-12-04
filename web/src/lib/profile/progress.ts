/**
 * Lo que se calcula a partir del perfil: total de puntos, nivel de la carta,
 * y media. Funciones puras; la interfaz solo pinta lo que devuelven.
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

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
