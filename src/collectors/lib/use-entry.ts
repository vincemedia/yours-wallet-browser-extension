'use client';

import { accounts } from '@/lib/data/accounts';
import { activityFor, marketTape } from '@/lib/data/activity';
import { useApp } from '@/lib/stores/app-store';
import type { ActivityEntry } from '@/lib/types';

/**
 * One event, from wherever it came from.
 *
 * An activity id can belong to three different places: the seeded history of
 * any of the decks, the market-wide tape, or this session's own log of things
 * you actually did. A detail screen reached by a link cannot know which, so it
 * asks here and gets the first that answers.
 *
 * The session log goes first. A purchase made ten seconds ago and a purchase
 * invented at build time can in principle collide on nothing, but the live one
 * is the one somebody is looking for.
 */
export function useEntry(id: string): ActivityEntry | undefined {
  const log = useApp((s) => s.log);

  const mine = log.find((e) => e.id === id);
  if (mine) return mine;

  for (const account of accounts) {
    const found = activityFor(account.id).find((e) => e.id === id);
    if (found) return found;
  }

  return marketTape(120).find((e) => e.id === id);
}
