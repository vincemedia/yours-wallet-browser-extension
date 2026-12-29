'use client';

import { useState } from 'react';
import Image from '@/image';
import { Check, RotateCcw } from 'lucide-react';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { getCollection } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Choosing what the showcase shows off.
 *
 * Tiles rather than rows, because this is the one screen where the picture is
 * the whole decision: a showcase is a wall, and you are hanging it. The order
 * is the order you tapped, so the first thing you pick leads — which is the
 * only ordering anybody can predict and the only one worth having.
 *
 * Picking nothing is a position, not a gap. An empty showcase falls back to
 * the dearest twelve, so "Let it pick" is a real button rather than a reset.
 */
export function HighlightsSheet({
  open,
  onOpenChange,
  accountId,
  owned,
  chosen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  /** Everything this deck holds, best first. */
  owned: Collectible[];
  /** The ids currently picked, in pick order. */
  chosen: string[];
}) {
  const toggleShowcase = useApp((s) => s.toggleShowcase);
  const clearShowcase = useApp((s) => s.clearShowcase);
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? owned.filter(
        (i) =>
          i.shortName.toLowerCase().includes(needle) ||
          (getCollection(i.collection)?.name ?? '').toLowerCase().includes(needle),
      )
    : owned;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="What to show off"
      description={
        chosen.length
          ? `${chosen.length} picked · they appear in the order you tapped them`
          : 'Nothing picked, so the showcase is leading with your dearest twelve'
      }
      className="h-[88dvh]"
      bodyClassName="pb-0"
    >
      <SearchField value={query} onChange={setQuery} placeholder={`Search ${owned.length} you hold`} />

      {shown.length ? (
        <div className="grid grid-cols-3 gap-2">
          {shown.map((item) => {
            const at = chosen.indexOf(item.id);
            const picked = at >= 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleShowcase(accountId, item.id)}
                aria-pressed={picked}
                aria-label={`${picked ? 'Remove' : 'Add'} ${item.shortName}`}
                className={cn(
                  'relative aspect-square overflow-hidden rounded-xl ring-2 transition-[box-shadow,opacity]',
                  picked ? 'ring-[var(--brand-mint)]' : 'opacity-70 ring-transparent hover:opacity-100',
                )}
              >
                <Image src={item.thumb} alt="" fill sizes="(max-width: 448px) 30vw, 128px" className="object-cover" />
                {picked ? (
                  <>
                    {/* The number, not just a tick: the order is the point. */}
                    <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 to-transparent px-1.5 pt-4 pb-1">
                      <span className="text-[0.62rem] font-bold text-white tabular-nums">{at + 1}</span>
                      <span className="grid size-4 place-items-center rounded-full bg-brand">
                        <Check className="size-2.5 text-primary-foreground" strokeWidth={3.4} />
                      </span>
                    </span>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="px-1 pt-6 text-center text-[0.85rem] text-muted-foreground">Nothing here matches “{query}”.</p>
      )}

      <div className="sticky bottom-0 -mx-4 mt-1 flex gap-2 bg-popover px-4 pt-3 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {chosen.length ? (
          <Button variant="secondary" size="xl" className="flex-1" onClick={() => clearShowcase(accountId)}>
            <RotateCcw className="size-4" />
            Let it pick
          </Button>
        ) : null}
        <Button variant="brand" size="xl" className="flex-[1.4]" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </div>
    </BottomSheet>
  );
}
