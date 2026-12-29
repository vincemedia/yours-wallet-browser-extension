import { askingPrice, isListed, itemOffers, listingPrice, listingSeller, sniped } from '@/lib/data/market';
import type { Collectible } from '@/lib/types';

/**
 * What the market is doing to one collectible.
 *
 * A marketplace that lists everything in existence is a catalogue, and a
 * catalogue is the one thing a collector can already get elsewhere. The three
 * states here are the three that mean something is happening: it is for sale,
 * somebody just took it, or somebody is asking for it. Everything else is a
 * picture of a card nobody is trading, and it belongs in the set's own screen
 * rather than in a market feed.
 *
 * Your own things are never any of these. What you hold is a tab away; seeing
 * it quoted back at you under "for sale" is the market telling you about
 * yourself.
 */

export type MarketState = 'sale' | 'sniped' | 'wanted' | 'yours';

export interface OnMarket {
  state: MarketState;
  /** The ask, what it went for, or the best bid — whichever applies. */
  price: number;
  /** The seller, or whoever took it. */
  who?: string;
  /** Hours since it went, for a snipe. */
  hours?: number;
  /** How many people are bidding, for a want. */
  bids?: number;
}

export function onMarket(item: Collectible, owned: boolean): OnMarket | undefined {
  if (owned) return undefined;

  if (isListed(item)) {
    return { state: 'sale', price: listingPrice(item), who: listingSeller(item) };
  }

  const gone = sniped(item);
  if (gone) {
    return { state: 'sniped', price: gone.price, who: gone.by, hours: gone.hours };
  }

  const bids = itemOffers(item.id);
  if (bids.length) {
    return {
      state: 'wanted',
      price: bids[0].price,
      who: bids[0].from,
      bids: bids.length,
    };
  }

  return undefined;
}

/**
 * Everything the market has something to say about, in the order given.
 *
 * `taken` is what you have just bought out of this feed. Owning something
 * normally takes it off the market, and a tile that vanishes under the card
 * that was growing out of it leaves the card with nowhere to shrink back to —
 * so it stays where it was, saying it is yours. The buying is the most
 * satisfying thing that happens on this screen and it should land somewhere
 * you can see.
 */
export function marketFeed(
  items: Collectible[],
  ownedIds: Set<string>,
  taken: ReadonlySet<string> = EMPTY,
): { item: Collectible; market: OnMarket }[] {
  const out: { item: Collectible; market: OnMarket }[] = [];
  for (const item of items) {
    if (taken.has(item.id)) {
      out.push({ item, market: { state: 'yours', price: listingPrice(item) } });
      continue;
    }
    const market = onMarket(item, ownedIds.has(item.id));
    if (market) out.push({ item, market });
  }
  return out;
}

const EMPTY: ReadonlySet<string> = new Set();

/**
 * How a state sorts when "what's moving" is the question.
 *
 * `yours` shares a rung with `sale` on purpose: you can only buy what was for
 * sale, so leaving it in the same bucket means the tile keeps the exact place
 * it had a second ago, which is the whole point of keeping it.
 */
export const HEAT: Record<MarketState, number> = {
  sale: 0,
  yours: 0,
  sniped: 1,
  wanted: 2,
};

/** The line under a tile, which is the market's answer rather than the card's. */
export function marketCaption(market: OnMarket): string {
  if (market.state === 'yours') {
    return `Bought for ${market.price.toFixed(4)} BSV`;
  }
  if (market.state === 'sniped') {
    const h = market.hours ?? 0;
    const when = h < 1 ? 'just now' : h < 24 ? `${Math.round(h)}h ago` : `${Math.round(h / 24)}d ago`;
    return `Gone ${when}`;
  }
  if (market.state === 'wanted') {
    return market.bids === 1 ? '1 bid in' : `${market.bids} bids in`;
  }
  return market.who ? `From ${market.who}` : 'For sale';
}

/** Where a collectible sits when nothing has happened to it at all. */
export function estimate(item: Collectible): number {
  return askingPrice(item);
}
