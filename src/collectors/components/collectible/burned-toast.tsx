'use client';

import Image from '@/image';
import { useMemo } from 'react';
import { motion } from 'motion/react';
import { Flame } from 'lucide-react';
import { rng } from '@/lib/rng';
import type { Collectible } from '@/lib/types';

/**
 * Something just stopped existing.
 *
 * The opposite of the claim toast, and it has to look like it: no way in, no
 * action, nothing to open. The thumbnail arrives whole and goes black under
 * your eyes with a last few embers off the top of it, which is the shortest
 * possible retelling of what you just watched happen — and the only honest
 * ending for a row with no button on it.
 *
 * "Burned to genesis block" rather than anything about permanence: the sat
 * went to the one address everybody knows nobody holds the key to, and naming
 * where it went says more than describing what cannot be undone. Nothing after
 * it on that line either — the set it came out of is a detail, and a detail
 * trailing a sentence like that one reads as an apology for it.
 */
export function BurnedToast({ item }: { item: Collectible }) {
  const embers = useMemo(() => {
    const r = rng(`burned-toast:${item.id}`);
    return Array.from({ length: 9 }, (_, i) => ({
      i,
      x: r.range(2, 42),
      rise: r.range(18, 40),
      size: r.range(1.6, 3),
      delay: r.range(0.18, 0.7),
      warm: r.chance(0.55) ? '#ff8a18' : '#ffc44d',
    }));
  }, [item.id]);

  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      <span className="relative size-12 shrink-0">
        <span className="relative block size-full overflow-hidden rounded-xl">
          <Image src={item.thumb} alt="" fill sizes="48px" className="object-cover" />
          {/* Char, climbing the same way it climbed on the sheet. */}
          <motion.span
            aria-hidden
            className="absolute inset-x-0 bottom-0 block"
            style={{
              background:
                'linear-gradient(to top, #050508 0%, #120c08 62%, rgba(255,128,20,0.9) 88%, rgba(255,190,70,0) 100%)',
            }}
            initial={{ height: '0%' }}
            animate={{ height: '116%' }}
            transition={{ duration: 0.95, delay: 0.12, ease: [0.5, 0, 0.75, 0.35] }}
          />
        </span>

        {embers.map((e) => (
          <motion.span
            key={e.i}
            aria-hidden
            className="absolute bottom-2 block rounded-full"
            style={{ left: e.x, width: e.size, height: e.size, background: e.warm }}
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: [0, 1, 0], y: -e.rise }}
            transition={{ duration: 0.9, delay: e.delay, ease: 'easeOut' }}
          />
        ))}

        <motion.span
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.75 }}
          className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full bg-[#1b120c] text-[#ff8a18] ring-2 ring-surface-raised"
        >
          <Flame className="size-3.5" strokeWidth={2.6} />
        </motion.span>
      </span>

      <motion.span
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
        className="min-w-0 flex-1"
      >
        <span className="block overflow-hidden text-[0.9rem] leading-tight font-bold text-ellipsis whitespace-nowrap">
          {item.shortName} is gone
        </span>
        <span className="block overflow-hidden text-[0.74rem] text-ellipsis whitespace-nowrap text-muted-foreground">
          Burned to genesis block
        </span>
      </motion.span>
    </div>
  );
}
