'use client';

import { useState } from 'react';
import Link from '@/link';
import { toast } from 'sonner';
import { Bell, ChevronRight, Gavel, Plus, Target } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { CeilingSheet } from '@/components/wants/ceiling-sheet';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import {
  describe,
  describeRank,
  exposure,
  rankOf,
  subjectOf,
  watching,
  type Catch,
  type Standing,
} from '@/lib/standing';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useHoldings } from '@/lib/use-account';
import { useStanding } from '@/lib/use-standing';
import { useWanted } from '@/lib/use-wants';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The want list, with numbers on it.
 *
 * A want list is a notepad until the app knows what you would pay. Then it is
 * an instruction, and the three things it can do on its own are the three
 * sections of this screen, in the order they are worth: what it has caught,
 * what it is standing on, and what is still just a wish.
 *
 * Caught comes first and is not a summary. A listing at or under your ceiling
 * is the entire point of the feature and it has a buy button on it, because
 * the alternative is a notification that sends you somewhere else to find the
 * thing it was telling you about.
 */
export default function WantsPage() {
  const account = useAccount();
  const holdings = useHoldings();
  const { list, hits } = useStanding();
  const wanted = useWanted();
  const acquire = useApp((s) => s.acquire);
  const charge = useApp((s) => s.charge);
  const [editing, setEditing] = useState<{ kind: Standing['kind']; target: string } | null>(null);

  // The plain wants, minus anything already standing: a card with a ceiling
  // is not also a wish.
  const standingItems = new Set(list.filter((x) => x.kind === 'item').map((x) => x.target));
  const wishes = wanted.ids
    .filter((id) => !standingItems.has(id) && !account.ownedIds.has(id))
    .map(getCollectible)
    .filter(Boolean) as Collectible[];

  const sets = list.filter((x) => x.kind === 'set');
  const items = list.filter((x) => x.kind === 'item');

  function take(hit: Catch) {
    charge(account.id, 'bsv', hit.price, `${hit.item.shortName} · caught`);
    acquire(account.id, [hit.item.id]);
    toast.success(`${hit.item.shortName} is yours`, {
      description: `${formatBsv(hit.price)} BSV · under your ceiling`,
    });
  }

  const empty = !list.length && !wishes.length;

  return (
    <Screen
      back="/community"
      title="Want list"
      eyebrow={account.name}
      action={
        <Button variant="secondary" size="icon-xl" aria-label="Watch a set" asChild>
          <Link href="/collection">
            <Plus className="size-[1.1rem]" />
          </Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-6 px-4 pt-2">
        {empty ? (
          <EmptyState
            title="Nothing on the list"
            body="Tap the heart on a card you are missing, or put a ceiling on a set you are trying to finish, and this screen starts watching the market for you."
            action={{ label: 'Find something', href: '/market' }}
          />
        ) : null}

        {hits.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={Target} title="Caught" hint="Listed at or under your ceiling" count={hits.length} />
            <ul className="flex flex-col gap-2">
              {hits.slice(0, 8).map((hit) => (
                <li key={hit.item.id} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3">
                  <Link href={`/collectible/${hit.item.id}`} className="shrink-0">
                    <Thumb
                      src={hit.item.thumb}
                      width={hit.item.width}
                      height={hit.item.height}
                      sizes="52px"
                      radius="rounded-xl"
                      className="size-[3.2rem] bg-background"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9rem] font-semibold">{hit.item.shortName}</p>
                    <p className="truncate text-[0.74rem] text-muted-foreground tabular-nums">
                      {formatBsv(hit.price)} BSV
                      {/* "0% under" is noise. A ceiling set at the floor is
                          doing its job when something lands on it. */}
                      <span className="text-positive">
                        {hit.under >= 0.01 ? ` · ${Math.round(hit.under * 100)}% under` : ' · on your ceiling'}
                      </span>
                      {hit.seller ? ` · ${hit.seller}` : ''}
                    </p>
                  </div>
                  <Button
                    variant="brand"
                    size="sm"
                    className="h-9 shrink-0 rounded-full px-3.5"
                    onClick={() => take(hit)}
                  >
                    Take it
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : list.length ? (
          <p className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5 text-[0.8rem] text-pretty text-muted-foreground">
            <Bell className="mt-0.5 size-4 shrink-0" />
            Nothing is under your ceilings right now. You will hear the moment one is, whether or not the app is open.
          </p>
        ) : null}

        {sets.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={Gavel} title="Sets you are closing" count={sets.length} />
            <ul className="flex flex-col gap-2">
              {sets.map((row) => (
                <StandingRow
                  key={row.id}
                  row={row}
                  owned={account.ownedIds}
                  onEdit={() => setEditing({ kind: row.kind, target: row.target })}
                />
              ))}
            </ul>
          </section>
        ) : null}

        {items.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={Gavel} title="Cards you are after" count={items.length} />
            <ul className="flex flex-col gap-2">
              {items.map((row) => (
                <StandingRow
                  key={row.id}
                  row={row}
                  owned={account.ownedIds}
                  onEdit={() => setEditing({ kind: row.kind, target: row.target })}
                />
              ))}
            </ul>
          </section>
        ) : null}

        {/* The sets this deck is furthest into and has not put a number on.
            One tap from a shrug to an instruction, which is the whole gap
            between a want list and a wallet that does something. */}
        {holdings.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={Plus} title="Put a number on a set" hint="One instruction instead of fifteen" />
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {holdings
                .filter((h) => !list.some((x) => x.kind === 'set' && x.target === h.collection.slug))
                .slice(0, 8)
                .map((h) => (
                  <button
                    key={h.collection.slug}
                    type="button"
                    onClick={() => setEditing({ kind: 'set', target: h.collection.slug })}
                    className="flex w-[8.5rem] shrink-0 flex-col gap-1.5 rounded-2xl bg-surface p-2 text-left transition-colors hover:bg-secondary"
                  >
                    <Thumb
                      src={h.collection.cardArt.thumb}
                      width={h.collection.cardArt.width}
                      height={h.collection.cardArt.height}
                      sizes="140px"
                      radius="rounded-xl"
                      className="aspect-square w-full bg-background"
                    />
                    <span className="truncate px-0.5 text-[0.78rem] font-semibold">{h.collection.name}</span>
                    <span className="px-0.5 pb-0.5 text-[0.68rem] text-muted-foreground tabular-nums">
                      {h.missing.length} to go
                    </span>
                  </button>
                ))}
            </div>
          </section>
        ) : null}

        {wishes.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={Bell} title="Still just wishes" hint="No number on them yet" count={wishes.length} />
            <ul className="flex flex-col gap-1.5">
              {wishes.slice(0, 10).map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3">
                  <Link href={`/collectible/${item.id}`} className="shrink-0">
                    <Thumb
                      src={item.thumb}
                      width={item.width}
                      height={item.height}
                      sizes="44px"
                      radius="rounded-lg"
                      className="size-11 bg-background"
                    />
                  </Link>
                  <p className="min-w-0 flex-1 truncate text-[0.88rem] font-semibold">{item.shortName}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-9 shrink-0 rounded-full px-3.5"
                    onClick={() => setEditing({ kind: 'item', target: item.id })}
                  >
                    Set a ceiling
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {editing ? (
        <CeilingSheet
          open
          onOpenChange={(next) => !next && setEditing(null)}
          kind={editing.kind}
          target={editing.target}
        />
      ) : null}
    </Screen>
  );
}

function Heading({
  icon: Icon,
  title,
  hint,
  count,
}: {
  icon: typeof Bell;
  title: string;
  hint?: string;
  count?: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 px-0.5">
      <h2 className="flex items-center gap-2 text-[1rem] font-bold">
        <Icon className="size-4 text-muted-foreground" />
        {title}
        {count ? (
          <span className="text-[0.76rem] font-semibold text-muted-foreground tabular-nums">{count}</span>
        ) : null}
      </h2>
      {hint ? <p className="shrink-0 text-[0.72rem] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function StandingRow({ row, owned, onEdit }: { row: Standing; owned: Set<string>; onEdit: () => void }) {
  const subject = subjectOf(row);
  const art = subject.item ?? subject.collection?.cardArt;
  const gaps = watching(row, owned).length;
  const most = exposure(row, owned);
  // A ceiling held as a bid is standing in a queue. Without the queue it is a
  // number that never fills for no reason you can see.
  const rank = row.bid ? rankOf(row) : null;

  return (
    <li>
      <button
        type="button"
        onClick={onEdit}
        className="flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3 text-left transition-colors hover:bg-secondary"
      >
        {art ? (
          <Thumb
            src={art.thumb}
            width={art.width}
            height={art.height}
            sizes="52px"
            radius="rounded-xl"
            className="size-[3.2rem] shrink-0 bg-background"
          />
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9rem] font-semibold">{subject.name}</span>
          <span className="block truncate text-[0.74rem] text-muted-foreground">{describe(row, owned)}</span>
          {rank ? (
            <span
              className={cn(
                'mt-0.5 block truncate text-[0.7rem] font-medium',
                rank.above === 0 ? 'text-positive' : 'text-muted-foreground',
              )}
            >
              {describeRank(rank, row.ceiling)}
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[0.86rem] font-bold tabular-nums">{formatBsv(row.ceiling)}</span>
          <span
            className={cn('block text-[0.68rem] tabular-nums', row.bid ? 'text-brand-ink' : 'text-muted-foreground')}
          >
            {row.bid && gaps > 1 ? `up to ${formatUsd(usd(most), { compact: true })}` : formatUsd(usd(row.ceiling))}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </button>
    </li>
  );
}
