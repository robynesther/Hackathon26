import type { CollectibleCard, Rarity } from '~/lib/domain/types';
import { CATALOG } from './catalog';

export const PACK_SIZE = 4;

/** Probabilidades por hueco. Los tres primeros, normales; el último, rara o mejor. */
const ODDS: Record<'base' | 'last', Record<Rarity, number>> = {
  base: { comun: 70, rara: 22, epica: 7, legendaria: 1 },
  last: { comun: 0, rara: 70, epica: 24, legendaria: 6 },
};

function pickRarity(table: Record<Rarity, number>, rnd: () => number): Rarity {
  const entries = Object.entries(table) as [Rarity, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = rnd() * total;
  for (const [r, w] of entries) {
    if ((roll -= w) < 0) return r;
  }
  return entries[entries.length - 1]![0];
}

/**
 * Las cartas de un sobre, ordenadas de menos a más rara para que la mejor
 * salga la última. En producción esto lo decide el servidor, nunca el
 * navegador: aquí solo vive para el adaptador de ejemplo.
 */
export function rollPack(rnd: () => number = Math.random): CollectibleCard[] {
  const out: CollectibleCard[] = [];
  for (let i = 0; i < PACK_SIZE; i++) {
    const rarity = pickRarity(i === PACK_SIZE - 1 ? ODDS.last : ODDS.base, rnd);
    const pool = CATALOG.filter((c) => c.rarity === rarity && !out.includes(c));
    out.push(pool[Math.floor(rnd() * pool.length)] ?? CATALOG[0]!);
  }
  const rank: Record<Rarity, number> = { comun: 0, rara: 1, epica: 2, legendaria: 3 };
  return out.sort((a, b) => rank[a.rarity] - rank[b.rarity]);
}
