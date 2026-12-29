import { collections, collectionSize, getCollectible, getCollection, itemsIn } from '@/lib/data/collections';
import { marketStats } from '@/lib/data/market';
import { rng } from '@/lib/rng';
import type { Drop } from '@/lib/types';

/**
 * The Launchpad.
 *
 * One drop is genuinely mintable end to end — the Otherworldly Magic card
 * packs, which hand off into the pack-opening reveal. Everything else is
 * history or anticipation: a countdown to something unannounced, and the sets
 * already in the app shown as the drops they once were.
 */

/** The one you can actually complete. */
export const liveDrop: Drop = {
  id: 'otherworldly-gen5',
  name: 'Otherworldly Magic: Generation 5 Packs',
  collection: 'champions',
  state: 'live',
  price: 0.128,
  supply: 2000,
  minted: 1743,
  at: '2026-10-11T16:00:00.000Z',
  blurb:
    'Ten cards a pack, drawn from the Generation 4 champion pool. Elementals, evolutions and the occasional Diamond.',
  pack: { cards: 10, from: 'generation-4' },
};

/** The teaser. Nothing is revealed but the clock. */
export const teaser = {
  id: 'unannounced',
  title: 'Something is growing',
  subtitle: 'A new set, from a name you know. Nothing else, yet.',
  at: '2026-10-28T17:00:00.000Z',
} as const;

/** Everything already in the app, presented as the drop it was. */
export const pastDrops: Drop[] = collections
  .filter((c) => c.slug !== 'passes')
  .map((c) => {
    const r = rng(`drop:${c.slug}`);
    const stats = marketStats(c.slug);
    return {
      id: `drop-${c.slug}`,
      name: c.name,
      collection: c.slug,
      state: 'sold-out' as const,
      price: stats.floor * r.range(0.14, 0.52),
      supply: collectionSize(c),
      minted: collectionSize(c),
      at: `${c.released}T12:00:00.000Z`,
      image: c.cover.thumb,
    };
  })
  .sort((a, b) => b.at.localeCompare(a.at));

export function dropCollection(drop: Drop) {
  return drop.collection ? getCollection(drop.collection) : undefined;
}

/** What a pack opens into: `n` cards drawn from the champion pool. */
export function openPack(packId: string, cards: number): string[] {
  const generation =
    getCollectible(packId)?.expansion === 'otherworldly-packs'
      ? 'generation-3'
      : (liveDrop.pack?.from ?? 'generation-4');
  const pool = itemsIn(generation).sort((a, b) => a.rank - b.rank);
  if (!pool.length) return [];
  const r = rng(`pack:${packId}`);
  const chosen: string[] = [];
  const seen = new Set<string>();
  // Weighted toward the common end, with a real chance of something good: a
  // pack where every card is a Mythic is not a pack, it is a prize.
  while (chosen.length < cards && seen.size < pool.length) {
    const lucky = r.chance(0.12);
    const span = lucky ? 0.15 : 1;
    const idx = Math.floor((lucky ? r.next() * span : 1 - (1 - r.next()) ** 0.7) * pool.length);
    const item = pool[Math.min(pool.length - 1, idx)];
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    chosen.push(item.id);
  }
  return chosen;
}
