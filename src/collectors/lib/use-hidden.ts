'use client';

import { useMemo } from 'react';
import { collections } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import type { Collectible, Collection } from '@/lib/types';

/**
 * What the user has chosen not to see.
 *
 * Everywhere that draws a list of sets — Explore, search, the shelf, the
 * marketplace — goes through here, so hiding one thing hides it everywhere
 * rather than in the one place somebody remembered to filter.
 *
 * A set's own screen is deliberately not filtered: hiding is about lists, and
 * a bookmark to something you own should not 404 because you tidied a feed.
 */
export function useHidden(): Set<string> {
  const hidden = useApp((s) => s.hidden);
  return useMemo(() => new Set(hidden), [hidden]);
}

/** Every collection except the ones put away. */
export function useVisibleCollections(): Collection[] {
  const hidden = useHidden();
  return useMemo(() => collections.filter((c) => !hidden.has(c.slug)), [hidden]);
}

/** The sets put away, for the screen that exists to bring them back. */
export function useHiddenCollections(): Collection[] {
  const hidden = useHidden();
  return useMemo(() => collections.filter((c) => hidden.has(c.slug)), [hidden]);
}

/** Drops anything belonging to a hidden set out of a mixed feed. */
export function keepVisible<T extends Pick<Collectible, 'collection'>>(items: T[], hidden: Set<string>): T[] {
  return hidden.size === 0 ? items : items.filter((i) => !hidden.has(i.collection));
}
