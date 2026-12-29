'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { ArrowUpRight, HandCoins } from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { Sparkline } from '@/components/market/sparkline';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { getCollection } from '@/lib/data/collections';
import { askingPrice, itemOffers, marketStats, usd } from '@/lib/data/market';
import { daysBack, formatPercent, formatUsd, timeAgo } from '@/lib/format';
import { overWindow, spotTrail, valueOf } from '@/lib/portfolio';
import { useAccount, useHoldings, useOwnedItems } from '@/lib/use-account';
import type { Collectible, Offer } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What the big number is, and what anybody has actually offered for it.
 *
 * "Collection value" was a claim the app could not support. The number is the
 * sum of every item's estimate, and an estimate is a guess about a thing
 * nobody has bought — a set with one recent sale and a thin book will quote a
 * figure no one would pay. Calling it spot value says what it is: the price
 * right now, on paper.
 *
 * So the sheet puts the other number next to it, which is the one that is
 * real: the total of every live offer somebody has made on something in this
 * deck. That one can be sold into this afternoon. A wallet that shows you only
 * the flattering figure is a wallet you stop believing on the day you try to
 * sell.
 */
/** How much of the past to show. Days, so the maths and the label agree. */
const RANGES = {
  week: { label: '1W', days: 7 },
  month: { label: '1M', days: 30 },
  quarter: { label: '3M', days: 90 },
  year: { label: '1Y', days: 365 },
} as const;

export function SpotValueSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const account = useAccount();
  const holdings = useHoldings();
  const items = useOwnedItems();
  const spot = valueOf(items);
  const [range, setRange] = useState<keyof typeof RANGES>('quarter');

  const year = spotTrail(account.id, spot.usd, 365);
  const window = year.slice(-RANGES[range].days);
  const moved = overWindow(window);

  // Which sets carried the quarter and which dragged on it. Measured on the
  // set's own standing rather than on your copies, because that is what
  // actually moved — your three cards did not change the market.
  const movers = holdings
    .map((h) => ({
      collection: h.collection,
      owned: h.owned.length,
      value: valueOf(h.owned).usd,
      change: marketStats(h.collection.slug).change24h,
    }))
    .sort((a, b) => Math.abs(b.change * b.value) - Math.abs(a.change * a.value))
    .slice(0, 5);

  // The best live offer on each thing, dearest first. Items nobody has bid on
  // are not in the list; an empty row is not information.
  const bid = items
    .map((item) => ({ item, offer: best(itemOffers(item.id)) }))
    .filter((row): row is { item: Collectible; offer: Offer } => row.offer != null)
    .sort((a, b) => b.offer.price - a.offer.price);

  const bidTotal = bid.reduce((sum, row) => sum + row.offer.price, 0);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Spot value"
      description="What it is worth on paper, and what somebody has offered."
      className="h-[86dvh]"
    >
      {/* The shape behind the number, before the arithmetic that explains
          it. A year is there if you want it; a week is usually the question. */}
      {items.length ? (
        <section className="rounded-[1.4rem] bg-surface p-4">
          <p className="flex items-baseline gap-1.5 text-[0.78rem]">
            <span className={cn('font-semibold tabular-nums', moved >= 0 ? 'text-positive' : 'text-destructive')}>
              {formatPercent(moved)}
            </span>
            <span className="text-muted-foreground">
              over {RANGES[range].label === '1Y' ? 'a year' : `the last ${RANGES[range].days} days`}
            </span>
          </p>
          <Sparkline
            values={window}
            className="mt-3 h-24 w-full"
            strokeWidth={2}
            color={moved >= 0 ? 'var(--brand-mint)' : 'var(--destructive)'}
            interactive
            format={(n) => formatUsd(n, { precise: true })}
            label={(i, length) => daysBack(length - 1 - i)}
          />
          <div className="mt-3 flex gap-1 rounded-full bg-background p-1">
            {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={range === key}
                onClick={() => setRange(key)}
                className={cn(
                  'flex-1 rounded-full py-1.5 text-[0.76rem] font-semibold transition-colors',
                  range === key ? 'bg-brand text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {RANGES[key].label}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Figure
          label="Spot"
          value={formatUsd(spot.usd, { compact: spot.usd >= 100_000 })}
          note="Every item at its current estimate"
        />
        <Figure
          label="Bid right now"
          value={formatUsd(usd(bidTotal))}
          note={bid.length ? `Across ${bid.length} ${bid.length === 1 ? 'card' : 'cards'}` : 'Nothing bid on yet'}
          tone="live"
          href="/offers"
          onNavigate={() => onOpenChange(false)}
        />
      </div>

      <p className="px-1 text-[0.82rem] leading-relaxed text-pretty text-muted-foreground">
        Spot is arithmetic, not an appraisal: each item priced at what the book says it is worth today, added up. Nobody
        has agreed to any of it. The second figure is money on the table: offers standing against things in this deck,
        which you could accept before lunch.
      </p>

      {/* Where the movement came from. A total that moves without saying
          which set moved it is a number you cannot do anything about. */}
      {movers.length ? (
        <section className="flex flex-col gap-2.5">
          <div className="px-0.5">
            <h3 className="text-[0.95rem] font-bold">What moved today</h3>
            <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">
              Each set&rsquo;s own standing, heaviest first.
            </p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {movers.map((row) => (
              <li key={row.collection.slug}>
                <Link
                  href={`/collection/${row.collection.slug}`}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
                >
                  <Thumb
                    src={row.collection.cardArt.thumb}
                    width={row.collection.cardArt.width}
                    height={row.collection.cardArt.height}
                    sizes="44px"
                    radius="rounded-lg"
                    className="size-11 shrink-0 bg-background"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9rem] leading-tight font-semibold">
                      {row.collection.name}
                    </span>
                    <span className="mt-0.5 block text-[0.72rem] text-muted-foreground tabular-nums">
                      {row.owned} {row.owned === 1 ? 'card' : 'cards'} ·{' '}
                      {formatUsd(row.value, { compact: row.value >= 100_000 })}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'shrink-0 text-[0.85rem] font-bold tabular-nums',
                      row.change >= 0 ? 'text-positive' : 'text-destructive',
                    )}
                  >
                    {formatPercent(row.change)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {bid.length ? (
        <section className="flex flex-col gap-2.5">
          <div className="px-0.5">
            <h3 className="text-[0.95rem] font-bold">Offers on your cards</h3>
            <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">
              The best standing offer on each. Tap one to answer it.
            </p>
          </div>
          <ul className="flex flex-col gap-1.5">
            {bid.map(({ item, offer }) => {
              // Against the item's own estimate, never the set's floor: a
              // floor compares a rare card to the cheapest thing in the set
              // and reports nonsense.
              const vs = offer.price / askingPrice(item) - 1;
              return (
                <li key={item.id}>
                  <Link
                    href={`/collectible/${encodeURIComponent(item.id)}`}
                    onClick={() => onOpenChange(false)}
                    className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
                  >
                    <Image
                      src={item.thumb}
                      alt=""
                      width={item.width}
                      height={item.height}
                      sizes="56px"
                      className="h-11 w-auto max-w-14 shrink-0 rounded-lg object-contain"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] leading-tight font-semibold">{item.shortName}</span>
                      {/* The set, before the offerer. Two cards in one deck
                          can share a name — a set with an edition of each wall
                          has several #01s — and two identical rows with
                          different prices read as a bug rather than as the two
                          copies they are. */}
                      <span className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
                        <Avatar seed={offer.fromHandle} size={14} />
                        <span className="truncate">
                          {getCollection(item.collection)?.name ?? item.collection} · {offer.from} ·{' '}
                          {timeAgo(offer.madeAt)}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[0.9rem] leading-none font-bold tabular-nums">
                        {formatUsd(usd(offer.price))}
                      </span>
                      <span
                        className={cn(
                          'mt-1 block text-[0.7rem] font-semibold tabular-nums',
                          vs >= 0 ? 'text-positive' : 'text-muted-foreground',
                        )}
                      >
                        {formatPercent(vs)} vs spot
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-secondary">
            <HandCoins className="size-4 text-muted-foreground" />
          </span>
          <p className="text-[0.85rem] text-pretty text-muted-foreground">
            Nobody has made an offer on anything in this deck yet. Listing something is the fastest way to find out what
            it is really worth.
          </p>
        </div>
      )}

      <Link
        href="/market/trades"
        onClick={() => onOpenChange(false)}
        className="mx-auto flex items-center gap-1 py-1 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        See every offer and swap
        <ArrowUpRight className="size-3.5" />
      </Link>
    </BottomSheet>
  );
}

/** The dearest standing offer, or nothing. */
function best(offers: Offer[]): Offer | undefined {
  return offers.length ? offers.reduce((top, o) => (o.price > top.price ? o : top)) : undefined;
}

/**
 * One of the two numbers.
 *
 * The live one wears the brand gradient rather than a tint of it, because it
 * is the figure somebody can act on and the other one is arithmetic. Its
 * copy goes dark for the same reason every brand button in this app does —
 * green on green is a colour, not a contrast.
 */
function Figure({
  label,
  value,
  note,
  tone,
  href,
  onNavigate,
}: {
  label: string;
  value: string;
  note: string;
  tone?: 'live';
  /** Where the figure goes when it is a thing you can go and answer. */
  href?: string;
  onNavigate?: () => void;
}) {
  const live = tone === 'live';

  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'text-[0.66rem] font-medium tracking-wide uppercase',
            live ? 'text-black/55' : 'text-muted-foreground',
          )}
        >
          {label}
        </span>
        {href ? (
          <ArrowUpRight className={cn('size-3.5 shrink-0', live ? 'text-black/55' : 'text-muted-foreground')} />
        ) : null}
      </span>
      <span className={cn('text-display mt-1 block text-[1.35rem] leading-none tabular-nums', live && 'text-black')}>
        {value}
      </span>
      <span className={cn('mt-1 block text-[0.68rem] text-pretty', live ? 'text-black/60' : 'text-muted-foreground')}>
        {note}
      </span>
    </>
  );

  const shell = cn('block rounded-xl p-3.5 text-left', live ? 'text-black' : 'bg-surface');
  const style = live ? { backgroundImage: 'var(--brand-gradient)' } : undefined;

  return href ? (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(shell, 'transition-[filter] hover:brightness-105')}
      style={style}
    >
      {body}
    </Link>
  ) : (
    <div className={shell} style={style}>
      {body}
    </div>
  );
}
