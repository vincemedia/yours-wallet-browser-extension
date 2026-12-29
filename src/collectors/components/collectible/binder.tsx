'use client';

import { useMemo, useState } from 'react';
import Image from '@/image';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The binder.
 *
 * Nine sleeves to a page, turning like a real one. This is the view that makes
 * a digital collection feel like a physical object — the grid is for finding
 * something, the binder is for looking at what you have, which is a different
 * activity and deserves a different surface.
 *
 * Empty sleeves are left in rather than collapsed. A page with three cards and
 * six gaps tells you more about a collection than a page with three cards.
 */
export function Binder({
  items,
  ownedIds,
  onOpen,
}: {
  items: Collectible[];
  ownedIds: Set<string>;
  onOpen: (id: string) => void;
}) {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);

  const pages = useMemo(() => {
    const out: Collectible[][] = [];
    for (let i = 0; i < items.length; i += 9) out.push(items.slice(i, i + 9));
    return out.length ? out : [[]];
  }, [items]);

  const current = pages[Math.min(page, pages.length - 1)] ?? [];

  function turn(delta: number) {
    const next = Math.max(0, Math.min(pages.length - 1, page + delta));
    if (next === page) return;
    setDirection(delta);
    setPage(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative [perspective:1600px]">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={page}
            custom={direction}
            initial={{ rotateY: direction > 0 ? 42 : -42, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: direction > 0 ? -42 : 42, opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: direction > 0 ? 'left center' : 'right center' }}
            className="grid grid-cols-3 gap-2 rounded-[1.4rem] bg-surface p-2.5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.8)]"
          >
            {Array.from({ length: 9 }, (_, i) => {
              const item = current[i];
              if (!item) {
                return (
                  <span
                    key={`empty-${i}`}
                    className="aspect-[3/4] rounded-lg border border-dashed border-border/70 bg-background/40"
                  />
                );
              }
              const owned = ownedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-lg bg-background/40 ring-1 ring-white/5"
                >
                  <Image
                    src={item.thumb}
                    alt={item.name}
                    fill
                    sizes="(max-width: 448px) 30vw, 128px"
                    className={cn(
                      'object-cover transition-transform duration-[var(--dur-base)] group-hover:scale-105',
                      !owned && 'opacity-40 saturate-[0.2]',
                    )}
                  />
                  {/* the sleeve: a sheen across the plastic */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/14 via-transparent to-white/5"
                  />
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Previous page"
          disabled={page === 0}
          onClick={() => turn(-1)}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <p className="text-[0.8rem] font-semibold text-muted-foreground tabular-nums">
          Page {page + 1} of {pages.length}
        </p>
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Next page"
          disabled={page >= pages.length - 1}
          onClick={() => turn(1)}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>
    </div>
  );
}
