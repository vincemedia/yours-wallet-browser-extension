'use client';

import { activityFor } from '@/lib/data/activity';
import { useApp } from '@/lib/stores/app-store';
import type { ActivityEntry } from '@/lib/types';

/**
 * One account's activity: what the seeded history says, plus what this session
 * actually did.
 *
 * The two are merged rather than stacked, because a feed that puts your own
 * purchase under a month of invented history is a feed nobody believes. Both
 * sides carry ISO timestamps, so sorting the strings sorts the events.
 */
export function useFeed(accountId: string): ActivityEntry[] {
  const log = useApp((s) => s.log);
  const mine = log.filter((e) => e.accountId === accountId);
  if (mine.length === 0) return activityFor(accountId);
  return [...mine, ...activityFor(accountId)].sort((a, b) => b.at.localeCompare(a.at));
}
