'use client';

import Link from '@/link';
import { motion } from 'motion/react';
import { ChevronRight, Shuffle } from 'lucide-react';
import { WrapFace } from '@/components/send/gift-wrap';
import { cn } from '@/lib/utils';

/**
 * Blind Swap, on the shelf.
 *
 * Three sealed packs fanned behind the proposition, breathing slightly, because
 * the whole offer is "one of these, and you do not get to choose". A picture of
 * a specific card would be a lie about what this is; a picture of three
 * identical wrappers is the truth and happens to look better.
 */
export function BlindSwapCard({ className }: { className?: string }) {
  return (
    <Link
      href="/blind"
      className={cn(
        'group relative flex items-center gap-4 overflow-hidden rounded-[1.6rem] bg-surface-raised p-4 transition-colors hover:bg-secondary',
        className,
      )}
    >
      {/* The pile. Fanned, so it reads as more than one and none of them yours. */}
      <span className="relative block h-[5.5rem] w-[4.5rem] shrink-0">
        {[
          { x: -14, r: -13, z: 'z-0', o: 0.55 },
          { x: 7, r: 9, z: 'z-10', o: 0.8 },
          { x: 0, r: -2, z: 'z-20', o: 1 },
        ].map((pack, i) => (
          <motion.span
            key={i}
            aria-hidden
            className={cn(
              // No rounding and no clip: the pack cuts its own silhouette, and
              // a rounded parent takes the crimps off and leaves a rectangle.
              // Narrower than the box it sits in, because a pack is taller
              // than it is wide — the cards inside it are.
              'absolute inset-y-0 left-1/2 w-[3.4rem] -translate-x-1/2 drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)]',
              pack.z,
            )}
            style={{ opacity: pack.o }}
            animate={{ x: pack.x, rotate: pack.r, y: [0, -3, 0] }}
            transition={{
              x: { duration: 0 },
              rotate: { duration: 0 },
              y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.34 },
            }}
          >
            <WrapFace />
          </motion.span>
        ))}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <Shuffle className="size-3.5 shrink-0 text-brand-ink" />
          <span className="text-[0.66rem] font-bold tracking-wide text-brand-ink uppercase">Blind Swap</span>
        </span>
        <span className="mt-1 block text-[1.05rem] leading-tight font-bold text-balance">Put one in, take one out</span>
        <span className="mt-1 block text-[0.76rem] leading-snug text-pretty text-muted-foreground">
          Nobody sees what comes back until it is open, including you.{' '}
          <span className="font-semibold text-foreground">10¢ a go.</span>
        </span>
      </span>

      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
