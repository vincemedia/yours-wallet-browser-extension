'use client';

import { bidsOn, bidTotal, worthTaking, type Bid } from '@/lib/bids';
import { useAccount } from '@/lib/use-account';

/**
 * What the deck in front of you has been offered.
 *
 * One seam, for the same reason `use-standing` is one: four surfaces read it —
 * the screen, the inbox, the Community row, the figure in the spot value sheet
 * — and a count that disagrees with itself across two of them is the kind of
 * thing nobody reports and everybody notices.
 */
export function useBids(): {
  list: Bid[];
  /** The ones near or above estimate, which are the ones to decide about. */
  good: Bid[];
  /** Everything on the table, in BSV. */
  total: number;
} {
  const account = useAccount();
  const list = bidsOn(account.ownedIds);
  return { list, good: worthTaking(list), total: bidTotal(list) };
}
