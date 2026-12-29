import { collections, collectionSize, getCollectible } from '@/lib/data/collections';
import { foxAt } from '@/lib/data/foxes';
import { askingPrice, isListed, listingPrice, traders } from '@/lib/data/market';
import { rng } from '@/lib/rng';
import type { Collectible } from '@/lib/types';

/**
 * Something turning up.
 *
 * Every other event in this wallet is something the user did: a buy, a sale, a
 * swap, a pack they tore open themselves. Nothing has ever arrived — and a card
 * landing while you are looking at the app is the whole emotional point of
 * collecting. A wallet where the only thing that ever happens is what you just
 * pressed is a wallet that feels like a spreadsheet with artwork in it.
 *
 * So this picks what turns up, and `components/shell/arrivals.tsx` decides
 * when. Three kinds, and all three move something: a card you did not have, a
 * listing of yours selling, money somebody owed you. An event that moves
 * nothing is a notification, and the inbox is already full of those.
 *
 * Seeded on the deck and a sequence number, so a session replays the same way
 * and nothing here reaches for `Math.random`.
 */

export type Arrival =
  | {
      kind: 'gift';
      item: Collectible;
      /** Who sent it, and the handle their showcase is under. */
      from: string;
      handle: string;
      note: string;
    }
  | {
      kind: 'sale';
      item: Collectible;
      to: string;
      handle: string;
      proceeds: number;
    }
  | {
      kind: 'payment';
      from: string;
      handle: string;
      assetId: string;
      ticker: string;
      amount: number;
      note: string;
    };

export interface Scene {
  /** Which deck is on screen. Seeds everything. */
  deckId: string;
  /** What it holds right now, session included. */
  owned: Set<string>;
  /** What it has put up for sale this session. */
  listings: { collectibleId: string; price: number }[];
}

/** What somebody says when they send a card for nothing. */
const GIFT_NOTES = [
  'Had a spare',
  'Saw the gap on your showcase',
  'For the set',
  'You will finish it before I do',
  'Found two in a pack',
  'Thanks for the swap',
  // Long enough to be cut off wherever it is shown, which is the case worth
  // having in the seed: people write paragraphs, and every surface that
  // carries a message has to survive one.
  'Been holding this since the mint and I kept meaning to send it over — you are the only person I know who is actually finishing the set, so it should be on your shelf rather than in my spares folder.',
];

/** What money arrives for. */
const PAYMENT_NOTES = [
  'Settling the swap',
  'My half of the pack',
  'For the Survivor',
  'Rounding up from last week',
  'Sorry it took so long',
];

/**
 * The next thing to turn up, or nothing.
 *
 * Nothing is a real answer: a deck holding one card has no sets in progress
 * and nobody buying from it, and inventing a gift for it would be the app
 * talking to itself.
 */
export function nextArrival(seq: number, scene: Scene): Arrival | null {
  const r = rng(`arrival:${scene.deckId}:${seq}`);
  const person = r.pick(traders);

  // A listing of yours selling is the rarest and the best, so it goes first
  // and only happens when there is genuinely something up for sale.
  const forSale = sellable(scene);
  if (forSale && r.chance(0.3)) {
    return {
      kind: 'sale',
      item: forSale.item,
      to: person.name,
      handle: person.handle,
      proceeds: forSale.price,
    };
  }

  if (r.chance(0.68)) {
    const item = giftable(scene, r.next());
    if (item) {
      return {
        kind: 'gift',
        item,
        from: person.name,
        handle: person.handle,
        note: r.pick(GIFT_NOTES),
      };
    }
  }

  // Money, in one of the two units anybody actually sends.
  const bsv = r.chance(0.6);
  return {
    kind: 'payment',
    from: person.name,
    handle: person.handle,
    assetId: bsv ? 'bsv' : 'nana',
    ticker: bsv ? 'BSV' : 'NANA',
    amount: bsv ? Math.round(r.range(0.004, 0.42) * 1e5) / 1e5 : Math.round(r.range(20, 900)),
    note: r.pick(PAYMENT_NOTES),
  };
}

/**
 * Something of yours a stranger would buy.
 *
 * Whatever is actually listed this session first. Failing that, one of the
 * holdings the seeded market already shows as being on sale — those are up as
 * far as every screen in the app is concerned, and a sale of one is the same
 * event.
 */
function sellable(scene: Scene): { item: Collectible; price: number } | null {
  for (const listing of scene.listings) {
    const item = getCollectible(listing.collectibleId);
    if (item && scene.owned.has(item.id)) return { item, price: listing.price };
  }
  for (const id of scene.owned) {
    const item = getCollectible(id);
    if (item && isListed(item)) return { item, price: listingPrice(item) };
  }
  return null;
}

/**
 * A card worth sending somebody.
 *
 * Out of a set they are part way through, because a gap closing is worth more
 * than a card from a set they have never touched — which is the same argument
 * the whole Collection tab is built on. Finite sets only: a gift drawn from a
 * million foxes would mean walking a million foxes, so the foxes get their own
 * branch and are made to order.
 */
function giftable(scene: Scene, roll: number): Collectible | undefined {
  const started = collections
    .map((collection) => {
      const held = collection.items.filter((i) => scene.owned.has(i.id)).length;
      const missing = collection.items.filter((i) => !scene.owned.has(i.id));
      return { collection, held, missing };
    })
    .filter((c) => c.held > 0 && c.missing.length > 0 && !c.collection.supply);

  // One in six is a fox, which is the common gift in this catalogue and the
  // only set big enough that nobody minds another one.
  if (roll < 0.17 || !started.length) {
    const fox = foxAt(Math.floor(roll * 97_000) + 2_000);
    if (fox && !scene.owned.has(fox.id)) return fox;
  }
  if (!started.length) return undefined;

  // The set nearest finishing. A gift lands hardest on the shelf somebody is
  // two cards from closing.
  const best = [...started].sort(
    (a, b) => b.held / collectionSize(b.collection) - a.held / collectionSize(a.collection),
  )[0];
  // Cheapest of what is missing: a stranger sending you the grail of the set
  // is not generous, it is unbelievable.
  return [...best.missing].sort((a, b) => askingPrice(a) - askingPrice(b))[
    Math.floor(roll * Math.min(6, best.missing.length))
  ];
}
