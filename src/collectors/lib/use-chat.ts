'use client';

import { useMemo } from 'react';
import { personaFor } from '@/lib/data/personas';
import { preview, seededThreads, type Thread } from '@/lib/chat';
import { useApp } from '@/lib/stores/app-store';
import { usePhaseStore } from '@/lib/stores/phase-store';
import { useAccount } from '@/lib/use-account';

/**
 * Every conversation, seeded history and this session folded together.
 *
 * The same merge the activity feed does, and for the same reason: a thread
 * that starts empty the moment you reply to it is a thread that has eaten the
 * conversation you were replying to. Newest last within a thread, newest
 * first across them.
 */
export function useThreads(): Thread[] {
  const account = useAccount();
  const mine = useApp((s) => s.chats);
  const on = usePhaseStore((s) => s.chats);
  const empty = usePhaseStore((s) => s.emptyDeck);

  return useMemo(() => {
    // Seeded off what the deck shipped with rather than what it holds right
    // now. A transcript built from live holdings rewrites itself the moment
    // one of them sells: the bid you accepted an hour ago comes back naming
    // a different card, which is a record of nothing.
    const seeded = on && !empty ? seededThreads(account.owns) : [];
    const byHandle = new Map(seeded.map((t) => [t.handle, t]));

    for (const [handle, messages] of Object.entries(mine)) {
      const existing = byHandle.get(handle);
      if (existing) {
        byHandle.set(handle, {
          ...existing,
          messages: [...existing.messages, ...messages],
        });
      } else {
        byHandle.set(handle, {
          handle,
          name: personaFor(handle)?.name ?? handle,
          messages,
        });
      }
    }

    return [...byHandle.values()]
      .filter((t) => t.messages.length)
      .sort((a, b) => (preview(a)?.at ?? '').localeCompare(preview(b)?.at ?? ''))
      .reverse();
  }, [account.owns, mine, on, empty]);
}

/** One conversation, or an empty one ready to be started. */
export function useThread(handle: string): Thread {
  const threads = useThreads();
  const found = threads.find((t) => t.handle === handle);
  return (
    found ?? {
      handle,
      name: personaFor(handle)?.name ?? handle,
      messages: [],
    }
  );
}

/**
 * Threads with something in them you have not opened.
 *
 * Only ever the other person's last word: a thread whose final line is yours
 * is a thread you are waiting on, not one you have missed.
 */
export function useUnreadChats(): number {
  const threads = useThreads();
  const read = useApp((s) => s.readChats);
  return threads.filter((t) => preview(t)?.from !== 'me' && !read.includes(t.handle)).length;
}
