'use client';

import Link from '@/link';
import { usePathname } from '@/navigation';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * The segment bar under the Market title.
 *
 * Scrollable rather than equal-width: four segments fit on a phone only if two
 * of them are abbreviated past recognition, and "Launchpad" abbreviated is not
 * a word. The active segment carries the brand gradient so it reads as the one
 * thing selected in a row of four, rather than as four buttons of equal weight.
 *
 * That gradient is one element with a shared layout id rather than a class on
 * whichever segment is current, so choosing another one slides the selection
 * across instead of extinguishing it here and lighting it there. The bar lives
 * in the layout, so it survives the navigation that moves it.
 */

export interface Segment {
  href: string;
  label: string;
  /** Count badge — unanswered trades, live drops. */
  badge?: number;
}

export function Segmented({ segments, className }: { segments: Segment[]; className?: string }) {
  const pathname = usePathname();
  return (
    <div role="tablist" className={cn('no-scrollbar flex gap-1.5 overflow-x-auto px-4', className)}>
      {segments.map((segment) => {
        const active = segment.href === pathname || (segment.href !== '/market' && pathname.startsWith(segment.href));
        return (
          <Link
            key={segment.href}
            href={segment.href}
            role="tab"
            aria-selected={active}
            className={cn(
              'relative flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-4 text-[0.85rem] font-semibold transition-colors',
              active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active ? (
              <motion.span
                aria-hidden
                layoutId="segment-pill"
                className="absolute inset-0 rounded-full bg-brand"
                transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
              />
            ) : null}
            <span className="relative">{segment.label}</span>
            {segment.badge ? (
              <span
                className={cn(
                  'relative flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.62rem] font-bold tabular-nums',
                  active ? 'bg-black/20 text-current' : 'bg-brand text-primary-foreground',
                )}
              >
                {segment.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
