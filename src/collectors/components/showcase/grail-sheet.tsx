'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Sparkles } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { askingPrice, usd } from '@/lib/data/market';
import { formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Choosing what the showcase leads with.
 *
 * The grail is the first thing anybody sees of a collection and it was picked
 * by price, which is a good default and a poor rule. The dearest card in a
 * deck is frequently not the one its owner would hang on the wall — the one
 * they queued for, the one they traded three others away for, the one that is
 * funny. A showcase is the one screen here that is entirely about what you
 * want said about you, so the choice belongs to the person it is about.
 *
 * Letting it pick is a real option rather than a reset, which is why the
 * dearest is always offered as itself at the top.
 */
export function GrailSheet({
  open,
  onOpenChange,
  accountId,
  owned,
  chosen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  /** Everything this deck holds, dearest first. */
  owned: Collectible[];
  /** What leads it now, however that was decided. */
  chosen?: string;
}) {
  const setGrail = useApp((s) => s.setGrail);
  const grails = useApp((s) => s.grails);
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const list = needle ? owned.filter((i) => i.name.toLowerCase().includes(needle)) : owned;

  function pick(item: Collectible) {
    setGrail(accountId, item.id);
    onOpenChange(false);
    toast.success('Leading with it', { description: item.shortName });
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="What leads your showcase"
      description="The first thing anybody sees of this collection"
      className="h-[86dvh]"
    >
      <SearchField value={query} onChange={setQuery} placeholder="Search what you hold" />

      {grails[accountId] ? (
        <Button
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => {
            setGrail(accountId, null);
            onOpenChange(false);
            toast.success('Back to the dearest', {
              description: owned[0]?.shortName ?? 'Whatever is worth most',
            });
          }}
        >
          <Sparkles className="size-4" />
          Let it pick the dearest
        </Button>
      ) : null}

      {list.length ? (
        <div className="grid grid-cols-3 gap-2">
          {list.slice(0, 60).map((item) => {
            const picked = item.id === chosen;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={picked}
                onClick={() => pick(item)}
                className="group relative block w-full min-w-0 text-left"
                title={item.name}
              >
                <Thumb
                  src={item.thumb}
                  width={item.width}
                  height={item.height}
                  sizes="120px"
                  radius="rounded-xl"
                  className={cn(
                    'aspect-square w-full bg-surface transition-transform group-active:scale-95',
                    picked && 'ring-2 ring-[var(--brand-mint)]',
                  )}
                />
                {picked ? (
                  <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-brand text-primary-foreground">
                    <Check className="size-3" />
                  </span>
                ) : null}
                <p className="mt-1 truncate px-0.5 text-[0.7rem] font-semibold">{item.shortName}</p>
                <p className="truncate px-0.5 text-[0.64rem] text-muted-foreground tabular-nums">
                  {formatUsd(usd(askingPrice(item)))}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="px-1 py-8 text-center text-[0.85rem] text-pretty text-muted-foreground">
          Nothing here matches “{query}”.
        </p>
      )}
    </BottomSheet>
  );
}
