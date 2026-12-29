'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ArrowUpRight, UserCheck } from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { getCollectible } from '@/lib/data/collections';
import { personaFor } from '@/lib/data/personas';
import { formatCompact } from '@/lib/format';

/**
 * You are following somebody now.
 *
 * Following a set is a promise about a number; following a person is a promise
 * about a room, so the toast leads with their face and says what they hold,
 * which is the thing you decided on. The way to their showcase is in it,
 * because the second question after "did that work" is always "so who are
 * they", and sending somebody back out to the list to find the row they just
 * pressed is the slowest possible answer.
 */
export function FollowedPersonToast({ handle }: { handle: string }) {
  const who = personaFor(handle);
  const owns = who?.owns ?? [];
  const sets = new Set(owns.map((id) => getCollectible(id)?.collection).filter(Boolean));

  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <motion.span
        className="relative shrink-0"
        initial={{ opacity: 0, scale: 0.84 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20, mass: 0.8 }}
      >
        {who ? <AccountAvatar account={who} size={48} /> : <Avatar seed={handle} size={48} />}
        {/* One beat, like something registering. */}
        <motion.span
          className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-brand ring-2 ring-surface-raised"
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 1.18, 1], opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.16, ease: 'easeOut' }}
        >
          <UserCheck className="size-3 text-primary-foreground" strokeWidth={3} />
        </motion.span>
      </motion.span>

      <motion.span
        className="min-w-0 flex-1"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
      >
        <span className="block truncate text-[0.9rem] leading-tight font-bold">Following {who?.name ?? handle}</span>
        <span className="block truncate font-mono text-[0.72rem] text-muted-foreground">@{handle}</span>
        <span className="block truncate text-[0.68rem] text-muted-foreground tabular-nums">
          {owns.length
            ? `${formatCompact(owns.length)} collectibles · ${sets.size} ${sets.size === 1 ? 'set' : 'sets'}`
            : 'Their buys and listings land in your feed'}
        </span>
      </motion.span>

      <Link
        href={`/u/${handle}`}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-secondary px-3.5 text-[0.8rem] font-semibold transition-colors hover:bg-accent"
      >
        Showcase
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}
