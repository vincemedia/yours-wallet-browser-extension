'use client';

import { caught, type Catch, type Standing } from '@/lib/standing';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';

/**
 * The standing wants of the deck you are in, and what they have caught.
 *
 * One seam, for the usual reason: four surfaces read this — the screen, the
 * inbox, a set's header, a card's own page — and the fallback to an empty list
 * plus the "is this one already standing" lookup are exactly the two things
 * that get written differently in four places.
 *
 * The record is selected whole and indexed here. A selector that returns
 * `s.standing[id] ?? []` hands `useSyncExternalStore` a fresh array every
 * render, which it refuses to cache.
 */
export function useStanding(): {
  list: Standing[];
  hits: Catch[];
  /** The instruction covering this target, where there is one. */
  on: (kind: Standing['kind'], target: string) => Standing | undefined;
  stand: (next: Omit<Standing, 'id' | 'at'>) => void;
  unstand: (id: string) => void;
} {
  const account = useAccount();
  const all = useApp((s) => s.standing);
  const stand = useApp((s) => s.stand);
  const unstand = useApp((s) => s.unstand);

  const list = all[account.id] ?? EMPTY;
  const hits = caught(list, account.ownedIds);

  return {
    list,
    hits,
    on: (kind, target) => list.find((x) => x.kind === kind && x.target === target),
    stand: (next) => stand(account.id, next),
    unstand: (id) => unstand(account.id, id),
  };
}

/** One array, so an untouched deck does not get a new one every render. */
const EMPTY: Standing[] = [];
