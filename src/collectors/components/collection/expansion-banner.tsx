'use client';

import Image from '@/image';
import Link from '@/link';
import { motion } from 'motion/react';
import { ChevronRight, Layers, X } from 'lucide-react';
import type { Collection } from '@/lib/types';

/**
 * The set's releases, at the top of the set.
 *
 * Two states, one strip. Unfiltered it is a way in: the logos in a row, the
 * count, and a link to the screen that shows them all. With one chosen it
 * becomes that release's own header, so arriving from a tile lands on the
 * thing you tapped rather than on a grid that happens to be shorter.
 *
 * The chosen state springs in rather than appearing, which is the nearest a
 * route change gets to carrying the tile with it.
 */
export function ExpansionBanner({
  collection,
  chosen,
  onClear,
}: {
  collection: Collection;
  chosen: string[];
  onClear: () => void;
}) {
  const all = collection.expansions ?? [];
  if (!all.length) return null;

  const one = chosen.length === 1 ? all.find((e) => e.slug === chosen[0]) : undefined;

  if (one) {
    const [ground, bright, deep] = one.palette.stops;
    return (
      <motion.div
        key={one.slug}
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, mass: 0.8 }}
        className="relative flex items-center gap-3 overflow-hidden rounded-[1.3rem] p-3"
        style={{ background: `linear-gradient(140deg, ${ground}, ${deep})` }}
      >
        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
          <Image src={one.art.thumb} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span
              className="rounded-md px-1.5 py-0.5 text-[0.56rem] font-bold tracking-[0.1em] text-white/80 uppercase"
              style={{ background: `${deep}cc` }}
            >
              {one.code}
            </span>
            <span className="overflow-hidden text-[1rem] leading-tight font-bold text-ellipsis whitespace-nowrap text-white">
              {one.name}
            </span>
          </span>
          <span className="mt-0.5 block text-[0.72rem] text-white/70 tabular-nums">
            {one.count} cards · minted {new Date(one.released).getFullYear()}
          </span>
        </span>
        <button
          type="button"
          onClick={onClear}
          aria-label="Show every expansion"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/45"
        >
          <X className="size-4" />
        </button>
        <span
          aria-hidden
          className="pointer-events-none absolute -top-10 -right-6 size-28 rounded-full opacity-45"
          style={{ background: `radial-gradient(circle, ${bright}, transparent 70%)` }}
        />
      </motion.div>
    );
  }

  return (
    <Link
      href={`/collection/${collection.slug}/expansions`}
      className="group flex items-center gap-3 rounded-[1.3rem] bg-[var(--tint-surface)] p-3 transition-colors hover:bg-[var(--tint-raised)]"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--tint-raised)]">
        <Layers className="size-[1.1rem]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] leading-tight font-bold">{all.length} expansions</span>
        <span className="block overflow-hidden text-[0.72rem] text-ellipsis whitespace-nowrap text-[var(--tint-muted-foreground)]">
          {all
            .slice(0, 3)
            .map((e) => e.name)
            .join(' · ')}
          {all.length > 3 ? ' and more' : ''}
        </span>
      </span>
      {/* The newest three, stacked the way they sit in a box. */}
      <span aria-hidden className="flex shrink-0 -space-x-3">
        {all.slice(0, 3).map((e, i) => (
          <span
            key={e.slug}
            className="relative size-9 overflow-hidden rounded-lg ring-2 ring-[var(--tint-surface)]"
            style={{ zIndex: 3 - i }}
          >
            <Image src={e.art.thumb} alt="" fill sizes="36px" className="object-cover" />
          </span>
        ))}
      </span>
      <ChevronRight className="size-4 shrink-0 text-[var(--tint-muted-foreground)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
