'use client';

import { notificationsFor } from '@/lib/data/notifications';
import { useApp } from '@/lib/stores/app-store';

/**
 * How many unread things are waiting for a deck.
 *
 * Two sources now: the seeded history, and whatever turned up while the app
 * was open. And one correction — the count used to read the seeded `read`
 * flag only, so clearing the inbox left the badge exactly where it was. A
 * badge that does not go down is a badge people stop seeing.
 *
 * Deliberately not the whole of what the inbox screen shows. That screen also
 * composes standing-want catches, live bids and a renewal warning, all of
 * which are derived rather than stored and would mean doing that work in the
 * tab bar on every render.
 */
export function useUnread(accountId: string): number {
  const inbox = useApp((s) => s.inbox);
  const read = useApp((s) => s.readNotifications);

  const seeded = notificationsFor(accountId).filter((n) => !n.read && !read.includes(n.id)).length;
  const live = inbox.filter((n) => n.accountId === accountId && !read.includes(n.id)).length;

  return seeded + live;
}
