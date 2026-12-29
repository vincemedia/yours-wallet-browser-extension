'use client';

import Image from '@/image';
import { Check } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { ProgressRing } from '@/components/progress-ring';
import { Tint } from '@/components/tint';
import { collectionSize, collections, getCollectible } from '@/lib/data/collections';
import { cashValue } from '@/lib/data/accounts';
import { askingPrice, marketStats } from '@/lib/data/market';
import { formatCompact, formatPercent, formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import type { Collectible } from '@/lib/types';
import type { LiveAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * A deck, as a pouch with its flap down.
 *
 * The flap carries the artwork and the money: it is the part you look at, so
 * it gets the picture, the name and the number. Its bottom edge bows out, which
 * is the whole trick — a straight line between two panels is a card split in
 * two, and a curved one is a lid lying over a body. Elliptical corner radii
 * rather than a clip path, so the artwork inside clips to the same curve
 * without a second element to keep in sync.
 *
 * Two pictures, doing two jobs. The face in the circle is whoever the deck is
 * — the thing it has chosen to wear — and the flap behind it is something else
 * out of the same pouch, so a deck shows you two of its own things rather than
 * the same one twice at two sizes.
 */

/** The bow. Wide and shallow: deeper and it reads as a smile. */
const FLAP = {
  borderBottomLeftRadius: '50% 20px',
  borderBottomRightRadius: '50% 20px',
};

/**
 * The one that looks good lying down.
 *
 * A flap is a letterbox about four hundred by a hundred, and a trading card
 * cropped into it is a strip of its own middle — the artwork, the name and the
 * frame all gone. So the pick is mostly about shape: square and landscape art
 * survives the crop, portrait does not, and among the survivors the rarest
 * wins because a deck should lead with something worth leading with.
 *
 * Never the picture the deck is wearing. The circle is already showing that,
 * and a card whose background is an enlargement of its own avatar looks like a
 * mistake rather than a choice.
 */
export function flapArt(account: LiveAccount, worn?: Collectible): Collectible | undefined {
  let best: Collectible | undefined;
  let bestScore = -Infinity;

  for (const id of account.ownedIds) {
    const item = getCollectible(id);
    if (!item || item.id === worn?.id) continue;

    const ratio = item.width / item.height;
    // Landscape is ideal, square is fine, portrait is where a crop starts
    // throwing away the thing you wanted to show.
    const shape = ratio >= 1.2 ? 3 : ratio >= 0.95 ? 2 : 0;
    // Rank is one-based and lower is rarer; a shallow curve so a common piece
    // of good shape still beats a mythic that is going to crop to nothing.
    const rarity = 1 / Math.sqrt(item.rank);
    const score = shape + rarity;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // A deck holding exactly one thing wears it in both places rather than
  // showing an empty flap.
  return best ?? worn;
}

export function DeckCard({
  account,
  active,
  onSelect,
  compact = false,
}: {
  account: LiveAccount;
  active: boolean;
  onSelect: () => void;
  compact?: boolean;
}) {
  const worn = account.avatarItem ? getCollectible(account.avatarItem) : undefined;
  const art = flapArt(account, worn);
  const owns = [...account.ownedIds];
  const held = valueOfIds(owns);
  const total = held.usd + cashValue(account);

  const sets = collections.filter((c) => c.items.some((i) => account.ownedIds.has(i.id)));

  /**
   * How far through the sets you could finish.
   *
   * Only the countable ones. A deck holding seven of a million Pixel Foxes is
   * not 0.0007% of the way through anything — the million swamps the twenty-
   * five-card set beside it and the ring reads empty for every deck on the
   * screen, which is the one thing it must never do.
   */
  const finite = sets.filter((c) => !c.supply);
  const reachable = finite.reduce((sum, c) => sum + collectionSize(c), 0);
  const toward = finite.reduce((n, c) => n + c.items.filter((i) => account.ownedIds.has(i.id)).length, 0);
  const done = reachable ? toward / reachable : 0;

  // A day's move for the whole deck: each set's move, weighted by how much of
  // this deck is in it. An unweighted average lets a set worth four dollars
  // swing a number that is mostly somewhere else.
  const change = (() => {
    let weight = 0;
    let sum = 0;
    for (const set of sets) {
      const mine = set.items.filter((i) => account.ownedIds.has(i.id));
      const value = mine.reduce((n, i) => n + askingPrice(i), 0);
      sum += value * marketStats(set.slug).change24h;
      weight += value;
    }
    return weight ? sum / weight : 0;
  })();

  if (compact) {
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className={cn(
          'flex w-full items-center gap-3 rounded-[1.25rem] px-3.5 py-3 text-left transition-colors',
          active ? 'bg-secondary' : 'bg-surface hover:bg-secondary',
        )}
      >
        <span className="relative shrink-0">
          <AccountAvatar account={account} size={42} />
          {active && (
            <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-brand text-primary-foreground ring-2 ring-secondary">
              <Check className="size-3" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{account.name}</span>
          <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            {reachable > 0 && <ProgressRing value={done} size={13} stroke={2} />}
            {formatCompact(owns.length)} {owns.length === 1 ? 'collectible' : 'collectibles'} · {sets.length}{' '}
            {sets.length === 1 ? 'set' : 'sets'}
          </span>
        </span>
        {!active ? (
          <span className="rounded-full bg-brand px-3 py-2 text-xs font-bold">Switch</span>
        ) : (
          <span className="text-right tabular-nums">
            <span className="block text-sm font-bold">{formatUsd(total)}</span>
            <span className={cn('block text-xs font-semibold', change >= 0 ? 'text-positive' : 'text-destructive')}>
              {formatPercent(change)}
            </span>
          </span>
        )}
      </button>
    );
  }

  return (
    <Tint stops={art?.palette.stops} intensity={0.95}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className={cn(
          'group block w-full overflow-hidden rounded-[1.5rem] text-left transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.99]',
          'bg-[var(--tint-surface)] ring-2',
          active ? 'ring-[var(--brand-mint)]' : 'ring-transparent',
        )}
      >
        <div
          className="relative isolate overflow-hidden px-4 pt-3.5 pb-6 shadow-[0_14px_28px_-18px_rgba(0,0,0,0.9)]"
          style={{ ...FLAP, background: 'var(--tint-raised)' }}
        >
          {art ? (
            <Image
              src={art.image}
              alt=""
              fill
              sizes="(max-width: 448px) 92vw, 412px"
              className="-z-10 object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.04]"
            />
          ) : null}
          {/* Heaviest where the words are and lightest where they are not,
              so the numbers have their ground and the picture still shows. A
              flat scrim over the whole flap turns every deck into the same
              dark rectangle with a different hue. */}
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-r from-black/88 via-black/60 to-black/25"
          />
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-transparent to-black/25"
          />

          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 overflow-hidden text-[1.05rem] leading-tight font-bold text-ellipsis whitespace-nowrap text-white">
              {account.name}
            </p>
            {active ? (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand shadow-[0_6px_16px_-6px_var(--brand-emerald)]">
                <Check className="size-3.5 text-primary-foreground" strokeWidth={3} />
              </span>
            ) : null}
          </div>

          {/* The face sits with the money rather than up in a corner: who the
              deck is and what it is worth are the two things you are choosing
              between, and they should be in one glance. */}
          <div className="mt-2.5 flex items-end gap-3">
            <AccountAvatar account={account} size={44} className="shrink-0 ring-2 ring-white/25" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.6rem] font-bold tracking-[0.14em] text-white/55 uppercase">Holding</p>
              <p className="text-display mt-0.5 text-[1.6rem] leading-none text-white tabular-nums">
                {formatUsd(total)}
              </p>
            </div>
            <p
              className={cn(
                'shrink-0 pb-0.5 text-[0.85rem] font-semibold tabular-nums',
                change >= 0 ? 'text-positive' : 'text-destructive',
              )}
            >
              {formatPercent(change)}
            </p>
          </div>
        </div>

        {/* The body: what is in the pouch, said quietly under the lid. */}
        <div className="flex items-center gap-3 px-4 pt-2 pb-3.5">
          <ProgressRing value={done} size={28} stroke={3} color="var(--tint-accent)" />
          <p className="min-w-0 flex-1 text-[0.78rem] font-semibold text-[var(--tint-foreground)] tabular-nums">
            {formatCompact(owns.length)}{' '}
            <span className="font-normal text-[var(--tint-muted-foreground)]">
              {owns.length === 1 ? 'collectible' : 'collectibles'} · {sets.length} {sets.length === 1 ? 'set' : 'sets'}
            </span>
          </p>
          <p className="shrink-0 overflow-hidden font-mono text-[0.68rem] text-ellipsis whitespace-nowrap text-[var(--tint-muted-foreground)]">
            {account.handle}
          </p>
        </div>
      </button>
    </Tint>
  );
}
