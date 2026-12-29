'use client';

import { motion } from 'motion/react';
import { markCarriesValue, TraitMark } from '@/components/collectible/trait-mark';
import { traitsWithRarity } from '@/lib/data/collections';
import { formatShare } from '@/lib/format';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Traits with how rare each one actually is in this set.
 *
 * The percentage is the point. "Element: Death" means nothing on its own; "2.4%
 * of the set" is the sentence a collector reads, and the bar under it is how
 * they compare two attributes without doing arithmetic.
 *
 * The cards tip into place as they are scrolled to, right column a beat behind
 * the left, in the same vocabulary the grids use — and each bar fills from its
 * left edge once its card has landed, so the share is something you watch being
 * measured rather than a width that was always there.
 */

const TIP_IN = { opacity: 0, y: 26, rotateX: -14, scale: 0.96 };
const TIP_REST = { opacity: 1, y: 0, rotateX: 0, scale: 1 };
/** How far the right column trails the left. */
const LAG = 0.085;
const VIEWPORT = { once: true, margin: '-30px' } as const;

export function TraitGrid({ item }: { item: Collectible }) {
  // Rarest first: the whole reason to show shares is to let the eye find the
  // one attribute worth bragging about without reading eleven percentages.
  const traits = [...traitsWithRarity(item)].sort((a, b) => a.share - b.share);
  if (!traits.length) return null;

  return (
    <div className="grid grid-cols-2 gap-2 [perspective:900px]">
      {traits.map((trait, i) => {
        const rare = trait.share <= 0.05;
        const lag = (i % 2) * LAG;
        return (
          <motion.div
            key={`${trait.name}-${i}`}
            className="relative overflow-hidden rounded-[1.4rem] bg-[var(--tint-surface)] p-3"
            initial={TIP_IN}
            whileInView={TIP_REST}
            viewport={VIEWPORT}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 32,
              mass: 0.8,
              delay: lag,
            }}
          >
            <div className="flex items-start gap-2.5">
              <TraitMark name={trait.name} value={String(trait.value)} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.66rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
                  {trait.name}
                </p>
                {/* The mark is the value when it is a number; printing it
                    again beside itself is not a second fact. */}
                {markCarriesValue(trait.name, String(trait.value)) ? null : (
                  <p className="mt-0.5 truncate text-[0.92rem] leading-tight font-bold">{String(trait.value)}</p>
                )}
              </div>
            </div>
            {trait.details?.description ? (
              <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-pretty text-[var(--tint-muted-foreground)]">
                {trait.details.description}
              </p>
            ) : null}

            <div className="mt-2.5 flex items-center gap-2">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--tint-border)]">
                <motion.span
                  className="block h-full origin-left rounded-full"
                  style={{
                    width: `${Math.max(3, Math.min(100, trait.share * 100))}%`,
                    background: rare ? 'var(--brand-gradient)' : 'var(--tint-accent)',
                  }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={VIEWPORT}
                  transition={{
                    duration: 0.72,
                    delay: 0.16 + lag,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </span>
              <span
                className={cn(
                  'shrink-0 text-[0.68rem] font-bold tabular-nums',
                  rare ? 'text-brand-ink' : 'text-[var(--tint-muted-foreground)]',
                )}
              >
                {formatShare(trait.share)}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
