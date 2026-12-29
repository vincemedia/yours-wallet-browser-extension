'use client';

import { useMemo } from 'react';
import { deckWants } from '@/lib/data/wants';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';

/**
 * What this deck is looking for.
 *
 * One seam, because the want list is read on four screens and written on three
 * of them, and the rule that makes it work is subtle enough to get wrong
 * twice: a deck that has never touched its list uses the seeded one — the gaps
 * in the sets it is furthest into, the same way every other collector's list
 * is built — and the first edit writes that list down as its own.
 *
 * Without the fallback the Community tab opens empty on a fresh install, which
 * is the one screen where empty teaches nothing: a swap needs both halves, and
 * with no want list there is never a second half.
 *
 * The record is selected whole and indexed here rather than selected by key —
 * a selector that builds an array hands `useSyncExternalStore` a new snapshot
 * on every render.
 */
export function useWanted() {
  const account = useAccount();
  const stored = useApp((s) => s.wanted)[account.id];
  const toggleWanted = useApp((s) => s.toggleWanted);
  const want = useApp((s) => s.want);

  const ids = useMemo(() => stored ?? deckWants(account.id), [stored, account.id]);
  const set = useMemo(() => new Set(ids), [ids]);

  return {
    ids,
    set,
    has: (id: string) => set.has(id),
    /** Whether the list is still the seeded one. */
    seeded: !stored,
    toggle(id: string) {
      if (stored) {
        toggleWanted(account.id, id);
        return;
      }
      // Writing the seed down, minus or plus the one being toggled, so the
      // next tap is an ordinary edit of an ordinary list.
      want(account.id, set.has(id) ? ids.filter((other) => other !== id) : [...ids, id]);
    },
  };
}
