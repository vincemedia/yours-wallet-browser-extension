'use client';

import { SEEDED_SIGN_INS, siteById, type Site } from '@/lib/data/sign-ins';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';

/**
 * The websites the active deck is signed in to.
 *
 * One seam, for the same reason `use-hidden` is one: the scanner, the settings
 * list and anything that counts them have to agree about what "signed in"
 * means, and the fallback to the seeded list is the part that is easy to
 * forget. Untouched decks read the seed; the first sign-in or sign-out
 * materialises a list of their own.
 *
 * The store is selected whole and indexed outside it. `s.signIns[id] ?? []`
 * builds a new array on every render, which is the shape `useSyncExternalStore`
 * refuses to cache.
 */
export function useSignIns(): {
  ids: string[];
  sites: Site[];
  signIn: (siteId: string) => void;
  signOut: (siteIds: string[]) => void;
  restore: (siteIds: string[]) => void;
} {
  const account = useAccount();
  const all = useApp((s) => s.signIns);
  const signIn = useApp((s) => s.signIn);
  const signOut = useApp((s) => s.signOut);
  const restoreSignIns = useApp((s) => s.restoreSignIns);

  const ids = all[account.id] ?? SEEDED_SIGN_INS;
  const sites = ids.map((id) => siteById.get(id)).filter(Boolean) as Site[];

  return {
    ids,
    sites,
    signIn: (siteId) => signIn(account.id, siteId),
    signOut: (siteIds) => signOut(account.id, siteIds),
    restore: (siteIds) => restoreSignIns(account.id, siteIds),
  };
}
