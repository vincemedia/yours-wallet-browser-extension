'use client';

import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';

/**
 * Which unit a price is quoted in.
 *
 * The app's own answer is BSV: a collectible is priced on a chain, the number
 * it sells for is a BSV number, and quoting a dollar figure as the price makes
 * the thing look like it is denominated in money it is not. But most people
 * arriving have no feel for what 0.6423 is, and a price nobody can read is not
 * a price — so it is a preference rather than a position.
 *
 * Only for what a collectible costs. A network fee, a balance and a ledger
 * line stay in BSV whatever this says, because those are BSV amounts rather
 * than prices: a fee quoted in dollars is a fee that will be wrong by the time
 * it confirms.
 */
export function useMoney(): {
  /** Whether dollars lead. */
  fiatFirst: boolean;
  /** The headline figure for a price in BSV. */
  price: (bsv: number, opts?: { compact?: boolean }) => string;
  /** The same price in the other unit, for the line underneath. */
  alt: (bsv: number) => string;
  /** The unit the headline is in, where a label is wanted beside it. */
  unit: string;
} {
  const fiatFirst = useApp((s) => s.fiatFirst);

  return {
    fiatFirst,
    price: (bsv, { compact = false } = {}) => (fiatFirst ? formatUsd(usd(bsv), { compact }) : formatBsv(bsv)),
    alt: (bsv) => (fiatFirst ? `${formatBsv(bsv)} BSV` : formatUsd(usd(bsv))),
    unit: fiatFirst ? 'USD' : 'BSV',
  };
}
