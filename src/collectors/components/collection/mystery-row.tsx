'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { UnwrapSheet } from '@/components/collectible/unwrap-sheet';
import { WrapFace } from '@/components/send/gift-wrap';
import { getCollectible } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import { usePhaseStore } from '@/lib/stores/phase-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The packs you have not opened.
 *
 * Above the shelf because they are not on it yet: a wrapped collectible is
 * yours and is not in your collection, and the whole point of the wrapper is
 * that nobody — including you — knows what it is until it is torn. So the row
 * can say how many there are and nothing else.
 *
 * It goes away entirely when there are none, rather than sitting there empty.
 * A permanent row for an occasional event is a row people stop seeing.
 */
export function MysteryRow({ className }: { className?: string }) {
  const account = useAccount();
  const parcels = useApp((s) => s.parcels);
  const [opening, setOpening] = useState<Collectible | null>(null);

  // Parcels live in their own store rather than on the account, so the demo
  // bench's empty wallet has to be honoured here as well or an empty deck
  // still has two packs waiting in it.
  const empty = usePhaseStore((s) => s.emptyDeck);
  const waiting = (empty ? [] : (parcels[account.id] ?? []))
    .map(getCollectible)
    .filter((i): i is Collectible => Boolean(i));

  // What is left once the one on screen is out of the way.
  const nextUp = waiting.find((i) => i.id !== opening?.id);

  // Tearing the last one empties the queue, and a row that disappears the
  // moment it is empty took the open sheet down with it — so the card you
  // had just pulled vanished before you could look at it. The row goes; the
  // sheet stays until it is closed.
  if (!waiting.length && !opening) return null;

  return (
    <>
      {waiting.length ? (
        <button
          type="button"
          onClick={() => setOpening(waiting[0])}
          className={cn(
            'group relative flex w-full items-center gap-4 overflow-hidden rounded-[1.4rem] bg-surface-raised p-3 text-left transition-colors hover:bg-secondary',
            className,
          )}
        >
          {/* The pile, fanned. Face down, obviously. */}
          {/* Wide enough for the fan. The box used to be one pack wide while
            the third pack sat 14px past its right edge, which is how a stack
            ends up leaning on the words beside it. */}
          <span className="relative block h-[4.5rem] w-[4.6rem] shrink-0">
            {waiting.slice(0, 3).map((item, i) => (
              <motion.span
                key={item.id}
                aria-hidden
                className="absolute inset-y-0 left-0 w-[2.85rem] drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                style={{ zIndex: 9 - i, opacity: 1 - i * 0.22 }}
                animate={{
                  x: i * 7,
                  rotate: i === 0 ? -3 : i === 1 ? 5 : 11,
                  y: [0, -2.5, 0],
                }}
                transition={{
                  x: { duration: 0 },
                  rotate: { duration: 0 },
                  y: {
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: i * 0.4,
                  },
                }}
              >
                <WrapFace />
              </motion.span>
            ))}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block text-[0.66rem] font-bold tracking-wide text-brand-ink uppercase">
              Waiting to be opened
            </span>
            <span className="mt-0.5 block text-[1.05rem] leading-tight font-bold">
              {waiting.length} {waiting.length === 1 ? 'pack' : 'packs'}
            </span>
            <span className="mt-0.5 block text-[0.74rem] text-balance text-muted-foreground">
              Sent to you wrapped. Nobody knows what is inside until you tear it.
            </span>
          </span>

          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </button>
      ) : null}

      {opening ? (
        <UnwrapSheet
          item={opening}
          open={Boolean(opening)}
          onOpenChange={(next) => !next && setOpening(null)}
          // Torn packs leave the store, so by the time this is read the one in
          // the sheet is already out of the queue. Filtered anyway: the sheet
          // is open before it is torn too.
          onNext={nextUp ? () => setOpening(nextUp) : undefined}
        />
      ) : null}
    </>
  );
}
