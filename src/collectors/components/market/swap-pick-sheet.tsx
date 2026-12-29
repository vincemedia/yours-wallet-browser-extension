'use client';

import { useState } from 'react';
import Image from '@/image';
import { Copy, Dices, Layers } from 'lucide-react';
import { CollectibleRow } from '@/components/collectible/collectible-row';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { collectionBySlug, getCollection } from '@/lib/data/collections';
import { anyDoubleIn, copiesOf, doublesOf } from '@/lib/data/doubles';
import { askingPrice, usd } from '@/lib/data/market';
import { formatUsd } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Choosing what to put in.
 *
 * Nobody puts their only one into a swap pile. They put in the spare — which
 * is why this opens on doubles and treats everything else as the thing you
 * have to go looking for. A list that leads with a card you hold once is a
 * list that has to be read defensively.
 *
 * And the honest answer to "which spare?" is usually "I don't care, something
 * out of that set" — so a set can be chosen instead of a card, and the pile
 * takes one of your spares from it. Picked rather than first-in-the-list, and
 * stable, because a screen that quietly swaps what you are giving away between
 * glances is not one you would press the button on.
 *
 * One tap chooses and closes. There is nothing to confirm: the confirmation is
 * the button underneath that costs ten cents.
 */
export function SwapPickSheet({
  open,
  onOpenChange,
  items,
  chosenId,
  onChoose,
  title = 'What are you putting in?',
  description = "It comes back as something worth roughly the same. Which one is nobody's choice.",
  spares = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: Collectible[];
  chosenId?: string;
  onChoose: (item: Collectible) => void;
  title?: string;
  description?: string;
  /**
   * Whether spares are the point.
   *
   * They are, in a swap pile: you put in the one you can afford to lose. They
   * are not when you are sending a present to somebody, where the whole list
   * is the list and a scope toggle is one more thing between you and the
   * thing you meant to send.
   */
  spares?: boolean;
}) {
  const account = useAccount();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'doubles' | 'all'>('doubles');

  const doubles = spares
    ? doublesOf(
        account.id,
        items.map((i) => i.id),
      )
    : [];

  // Sets you hold more than one spare in — one spare is just that card, and
  // offering "a random one of these" out of a choice of one is a riddle.
  const bySet = new Map<string, Collectible[]>();
  for (const item of doubles) {
    bySet.set(item.collection, [...(bySet.get(item.collection) ?? []), item]);
  }
  const sets = [...bySet.entries()].filter(([, inSet]) => inSet.length > 1).sort((a, b) => b[1].length - a[1].length);

  const pool = spares && scope === 'doubles' && doubles.length ? doubles : items;
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? pool.filter(
        (i) =>
          i.shortName.toLowerCase().includes(needle) ||
          (getCollection(i.collection)?.name ?? '').toLowerCase().includes(needle),
      )
    : pool;

  function take(item: Collectible) {
    onChoose(item);
    onOpenChange(false);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} description={description} className="h-[86dvh]">
      {/* Whole sets first: the fastest answer to this question is "any spare
          out of that one", and making somebody scroll a list to say it is
          making them do the pile's job. */}
      {spares && sets.length && !needle ? (
        <section className="flex flex-col gap-2">
          <p className="px-0.5 text-[0.78rem] font-medium text-muted-foreground">
            Or let the pile choose, out of a set
          </p>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {sets.map(([slug, inSet]) => {
              const collection = collectionBySlug.get(slug);
              if (!collection) return null;
              const pick = anyDoubleIn(account.id, slug, doubles);
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => pick && take(pick)}
                  className="flex w-[8.5rem] shrink-0 flex-col gap-2 rounded-2xl bg-surface p-2.5 text-left transition-colors hover:bg-secondary"
                >
                  <span className="relative block aspect-square w-full overflow-hidden rounded-xl">
                    <Image src={collection.cardArt.thumb} alt="" fill sizes="136px" className="object-cover" />
                    <span className="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[0.62rem] font-bold text-white backdrop-blur-sm">
                      <Dices className="size-2.5" />
                      {inSet.length}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[0.8rem] leading-tight font-semibold">{collection.name}</span>
                    <span className="block truncate text-[0.68rem] text-muted-foreground">Any of your spares</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* The two lists, named for what they are rather than "filter". */}
      {spares && doubles.length ? (
        <div className="flex gap-1.5">
          <Scope
            label="Doubles"
            count={doubles.length}
            icon={Copy}
            on={scope === 'doubles'}
            onSelect={() => setScope('doubles')}
          />
          <Scope
            label="Everything"
            count={items.length}
            icon={Layers}
            on={scope === 'all'}
            onSelect={() => setScope('all')}
          />
        </div>
      ) : null}

      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={`Search ${pool.length} ${spares ? 'swappable' : 'collectibles'}`}
      />

      {shown.length ? (
        <ul className="flex flex-col gap-1.5">
          {shown.map((item) => {
            const copies = copiesOf(account.id, item.id);
            return (
              <li key={item.id} className="relative">
                <CollectibleRow
                  item={item}
                  selectable
                  selected={item.id === chosenId}
                  onToggleSelected={() => take(item)}
                />
                {/* How many you hold, on the row rather than in a tooltip —
                    it is the one fact that decides whether giving this away
                    costs you anything. */}
                {copies > 1 && scope === 'all' ? (
                  <span className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[0.58rem] font-bold text-white backdrop-blur-sm">
                    <Copy className="size-2" />
                    {copies}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-1 pt-6 text-center text-[0.85rem] text-pretty text-muted-foreground">
          {needle
            ? `Nothing here matches “${query}”.`
            : spares
              ? 'No spares in this deck. Anything you hold once is still swappable, so switch to Everything.'
              : 'Nothing in this deck yet.'}
        </p>
      )}

      {spares && scope === 'doubles' && doubles.length ? (
        <p className="px-1 pb-1 text-center text-[0.72rem] text-pretty text-muted-foreground tabular-nums">
          {doubles.length} spares, {formatUsd(usd(doubles.reduce((n, i) => n + askingPrice(i), 0)))} between them.
          Nothing here is the only one you have.
        </p>
      ) : null}
    </BottomSheet>
  );
}

function Scope({
  label,
  count,
  icon: Icon,
  on,
  onSelect,
}: {
  label: string;
  count: number;
  icon: typeof Copy;
  on: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={on}
      className={cn(
        'flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[0.8rem] font-semibold transition-colors',
        on ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset' : 'bg-surface hover:bg-secondary',
      )}
    >
      <Icon className="size-3.5" />
      {label}
      <span className="text-[0.72rem] font-normal text-muted-foreground tabular-nums">{count}</span>
    </button>
  );
}
