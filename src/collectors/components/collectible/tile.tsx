'use client';

import { useState } from 'react';

import { Children } from 'react';
import Image from '@/image';
import { motion } from 'motion/react';
import { Check, Sparkles, Target, UserRound, Zap } from 'lucide-react';
import { OnMarketSticker } from '@/components/collectible/on-market-sticker';
import Link from '@/link';
import { Stagger, StaggerItem } from '@/components/stagger';
import { marketStats } from '@/lib/data/market';
import { seededRedemption } from '@/lib/redeem';
import { useApp } from '@/lib/stores/app-store';
import { marketCaption, type OnMarket } from '@/lib/market-state';
import { useEquip } from '@/lib/use-equip';
import { formatCompact } from '@/lib/format';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One item in a grid.
 *
 * Unowned items are shown rather than hidden, dimmed and desaturated — that is
 * what turns a collection screen into a set to finish. They stay tappable,
 * because the thing you want most when you see a gap is to find out what it
 * would cost to fill it.
 *
 * The cell is always square so the grid never steps, but the artwork inside it
 * is not: a trading card gets a box its own shape, centred, with square
 * corners. Rounding a box the picture does not reach is rounding off the bars
 * either side of it, and cropping a card to a square takes its name and its
 * stats away. Every mark — the sticker, the tick, the ring — is anchored to
 * that inner box rather than the cell, so nothing floats in the gap beside a
 * portrait.
 */
export function CollectibleTile({
  item,
  owned,
  density = 2,
  price,
  priority = false,
  href,
  onClick,
  className,
  dimUnowned = true,
  /** Hide the collection name repeated inside its own collection. */
  short = false,
  /** Rarity says nothing in a set where every item carries the same label. */
  hideRarity = false,
  selectable = false,
  selected = false,
  onToggleSelected,
  fresh = false,
  market,
}: {
  item: Collectible;
  owned: boolean;
  density?: 2 | 4;
  /** Shown bottom-right when the item is listed. */
  price?: number;
  priority?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
  short?: boolean;
  hideRarity?: boolean;
  /**
   * Fade what you do not own. True inside a set, where a gap is the point.
   * False in a discovery feed, where everything is unowned and fading all of it
   * says nothing while making the whole screen look broken.
   */
  dimUnowned?: boolean;
  /** Selection mode: the tile picks rather than opens. */
  selectable?: boolean;
  selected?: boolean;
  onToggleSelected?: () => void;
  /** Arrived this session and not looked at yet. */
  fresh?: boolean;
  /** What the market is doing to it, where that is the point of the grid. */
  market?: OnMarket;
}) {
  /**
   * The word across the corner.
   *
   * A pass that has been used, and now a collectible whose physical twin has
   * been claimed. Both mean the same thing to somebody scanning a shelf —
   * this one has already been spent — so they get the same stamp rather than
   * a second vocabulary.
   */
  const redeemed = useApp((s) => s.redemptions)[item.id];
  const stamp =
    item.status === 'redeemed' || item.status === 'expired'
      ? item.status
      : item.physical && (redeemed ?? seededRedemption(item))
        ? 'redeemed'
        : null;

  const sizes = density === 2 ? '(max-width: 448px) 46vw, 206px' : '(max-width: 448px) 23vw, 104px';

  // The artwork's own box inside the square cell. Give it the picture's ratio
  // and `object-cover` crops nothing, because there is nothing to crop: the
  // box already is the shape of the thing in it.
  const ratio = item.width / item.height;
  const square = Math.abs(ratio - 1) < 0.04;
  const inset = square
    ? undefined
    : ratio < 1
      ? { insetInline: `${((1 - ratio) / 2) * 100}%`, insetBlock: 0 }
      : { insetBlock: `${((1 - 1 / ratio) / 2) * 100}%`, insetInline: 0 };

  // Artwork fades in over a sweeping placeholder rather than snapping into a
  // dark square. next/image calls onLoad for an already-cached picture too, so
  // a second visit does not sit on a skeleton it does not need.
  const [loaded, setLoaded] = useState(false);

  // The picture the active account is wearing, so the one tile that is also
  // your face is findable in a grid of three hundred.
  const wearing = useEquip().isWorn(item.id);

  // A set whose items are called after their mint number — Pixel Foxes #46464 —
  // would otherwise print that number twice, once as the name and once as the
  // line under it. Where the two agree, the rank is the thing worth saying.
  const title = short ? item.shortName : item.name;
  const mint = item.mintNumber ? `#${item.mintNumber}` : null;
  // In a market grid the line under the picture answers the market's question
  // rather than the card's: what a thing is rarity-wise matters less than that
  // it went twenty minutes ago.
  const caption =
    (market && marketCaption(market)) ||
    (!hideRarity && item.rarityLabel) ||
    (mint && mint !== title ? mint : null) ||
    `Rank ${formatCompact(item.rank)}`;

  const gone = market?.state === 'sniped';
  const justBought = market?.state === 'yours';

  const body = (
    <>
      <div className="relative aspect-square w-full">
        <div
          className={cn(
            '@container absolute overflow-hidden',
            square ? 'inset-0 rounded-[1.05rem] bg-surface' : 'bg-transparent',
          )}
          style={inset}
        >
          {!loaded ? <span aria-hidden className="skeleton-sweep" /> : null}
          <Image
            src={item.thumb}
            alt={item.name}
            fill
            sizes={sizes}
            priority={priority}
            onLoad={() => setLoaded(true)}
            className={cn(
              'object-cover transition-[filter,transform,opacity] duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
              !loaded && 'opacity-0',
              loaded && (owned || !dimUnowned) ? 'group-hover:scale-[1.03]' : null,
              loaded && !owned && dimUnowned
                ? 'opacity-45 saturate-[0.25] group-hover:opacity-70 group-hover:saturate-50'
                : null,
              // Already somebody's. Drained of colour rather than dimmed, so it
              // reads as a thing that has happened rather than a thing you do
              // not have — the grid is full of those either way.
              loaded && gone ? 'saturate-[0.12] contrast-[0.95] group-hover:saturate-[0.45]' : null,
            )}
          />
          {!owned && dimUnowned ? (
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-background/35" />
          ) : null}
          {gone ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-background/45 transition-colors duration-[var(--dur-base)] group-hover:bg-background/20"
            />
          ) : null}
          {justBought ? (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-[var(--brand-mint)] ring-inset"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.55] }}
              transition={{ duration: 0.9, times: [0, 0.3, 1], ease: 'easeOut' }}
            />
          ) : null}
          {selectable ? (
            <>
              <span
                aria-hidden
                className={cn(
                  'pointer-events-none absolute inset-0 ring-inset transition-all duration-[var(--dur-quick)]',
                  square && 'rounded-[1.05rem]',
                  selected ? 'bg-brand/18 ring-3 ring-[var(--brand-mint)]' : 'ring-0',
                )}
              />
              <span
                aria-hidden
                className={cn(
                  'absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border-2 transition-colors',
                  selected
                    ? 'border-transparent bg-brand text-primary-foreground'
                    : 'border-white/70 bg-black/35 backdrop-blur-sm',
                )}
              >
                {selected ? <Check className="size-3.5" /> : null}
              </span>
            </>
          ) : null}

          {/* The one thing you have not seen yet, in a grid of things you
            have. Top left, where the owned mark would be — in a set every
            tile is yours, so that corner is free, and in a feed nothing is
            fresh because nothing there has arrived. */}
          {fresh && !selectable ? (
            <span className="absolute top-1.5 left-1.5 flex h-5 items-center gap-1 rounded-full bg-brand pr-2 pl-1.5 text-primary-foreground shadow-[0_0_14px_-2px_var(--brand-emerald)]">
              <Sparkles className="size-3 shrink-0" />
              <span className="text-[0.58rem] leading-none font-bold tracking-wide uppercase">New</span>
            </span>
          ) : null}

          {/* What the market is doing to it, in the corner the sticker does
              not use. A snipe is somebody's name and a want is a count: both
              are the reason to tap rather than scroll past. */}
          {gone && !selectable ? (
            <span className="absolute top-1.5 left-1.5 flex h-5 max-w-[calc(100%-0.75rem)] items-center gap-1 rounded-full bg-black/70 pr-2 pl-1.5 text-white backdrop-blur-sm">
              <Zap className="size-3 shrink-0" fill="currentColor" />
              <span className="truncate text-[0.58rem] leading-none font-bold tracking-wide uppercase">
                {market?.who ? `Sniped by ${market.who}` : 'Sniped'}
              </span>
            </span>
          ) : null}

          {/* Lands rather than appears. The card you just bought shrinks back
              into this tile, and a flat label waiting for it is the end of an
              animation that had been going somewhere. */}
          {justBought && !selectable ? (
            <motion.span
              initial={{ opacity: 0, scale: 0.4, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.1 }}
              className="absolute top-1.5 left-1.5 flex h-5 items-center gap-1 rounded-full bg-brand pr-2 pl-1.5 text-primary-foreground shadow-[0_0_16px_-2px_var(--brand-emerald)]"
            >
              <Check className="size-3 shrink-0" />
              <span className="text-[0.58rem] leading-none font-bold tracking-wide uppercase">Yours</span>
            </motion.span>
          ) : null}

          {market?.state === 'wanted' && !selectable ? (
            <span className="absolute top-1.5 left-1.5 flex h-5 items-center gap-1 rounded-full bg-[var(--brand-emerald)]/85 pr-2 pl-1.5 text-primary-foreground backdrop-blur-sm">
              <Target className="size-3 shrink-0" />
              <span className="text-[0.58rem] leading-none font-bold tracking-wide uppercase">Wanted</span>
            </span>
          ) : null}

          {/* A bare tick is a question. In a feed where most things are not
            yours, the one mark saying this one is has to say so in a word —
            and drops back to the tick alone only where there is no room for
            one. Stands down for a fresh purchase, which is already wearing a
            mark that says the same thing with more feeling. */}
          {owned && !dimUnowned && !selectable && !fresh && !justBought ? (
            <span className="absolute top-1.5 left-1.5 flex h-5 items-center gap-1 rounded-full bg-brand pr-1 pl-1 text-primary-foreground @min-[7rem]:pr-2">
              <Check className="size-3 shrink-0" />
              <span className="hidden text-[0.58rem] leading-none font-bold tracking-wide uppercase @min-[7rem]:block">
                Owned
              </span>
              <span className="sr-only @min-[7rem]:hidden">In your collection</span>
            </span>
          ) : null}

          {/* The one you are wearing, in a row of ones you are not. Top right,
            because the top left is already answering a different question. */}
          {wearing && !selectable ? (
            <span
              className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-brand text-primary-foreground"
              title="Your picture"
            >
              <UserRound className="size-3" />
            </span>
          ) : null}

          {/* The same sticker the opened card wears, small. A price in a grey
            pill is a label on a picture; a price on a sticker is a thing
            somebody put up for sale, which is what it is.

            Sat fully on the card rather than hung off its corner: this box
            clips, so anything over the edge comes back as a sticker with a
            bite out of it. */}
          {price != null && !justBought ? (
            <OnMarketSticker
              price={price}
              mine={owned}
              className="absolute top-2 left-2 size-[3.1rem] @min-[7rem]:size-[3.6rem]"
            />
          ) : null}

          {/* Bottom left, because the top left is the market's corner and a
              redeemed pass can still be for sale — stacked, the sticker and
              the stamp were one unreadable smudge. */}
          {stamp ? (
            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[0.6rem] font-semibold tracking-wide text-white/90 uppercase backdrop-blur-sm">
              {stamp}
            </span>
          ) : null}
        </div>
      </div>

      {density === 2 ? (
        <div className="mt-1.5 min-w-0 px-0.5">
          <p
            className={cn(
              'overflow-hidden text-[0.78rem] leading-tight font-semibold text-ellipsis whitespace-nowrap',
              owned || !dimUnowned ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {title}
          </p>
          <p className="overflow-hidden text-[0.68rem] text-ellipsis whitespace-nowrap text-muted-foreground tabular-nums">
            {caption}
          </p>
        </div>
      ) : null}
    </>
  );

  // `w-full` is load-bearing: a button in a grid cell sizes to its content, so
  // without it a tile is as wide as its longest word and the row stops lining
  // up. A link does not have that problem, which is how it hid for a while.
  const classes = cn(
    'group block w-full min-w-0 transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.97]',
    className,
  );

  if (selectable) {
    return (
      <button type="button" onClick={onToggleSelected} aria-pressed={selected} className={cn(classes, 'text-left')}>
        {body}
      </button>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(classes, 'text-left')}>
        {body}
      </button>
    );
  }

  return (
    <Link href={href ?? `/collectible/${encodeURIComponent(item.id)}`} className={classes}>
      {body}
    </Link>
  );
}

/**
 * Grid geometry in one place, as classes rather than a component, so a plain
 * div and an animated one can lay tiles out identically.
 */
export function gridClass(density: 2 | 4 = 2, className?: string): string {
  return cn(
    // `content-visibility` on the cells, not the grid: a set of a million is
    // thousands of tiles deep by the time anyone stops scrolling, and the ones
    // above the fold should not be laid out or painted to prove it. The
    // intrinsic size is a tile at two columns, which is close enough that the
    // scrollbar does not lurch when a row comes back.
    'grid gap-3 [&>*]:[contain-intrinsic-size:auto_224px] [&>*]:[content-visibility:auto]',
    density === 2 && 'grid-cols-2',
    density === 4 && 'grid-cols-4 gap-2',
    className,
  );
}

export function CollectibleGrid({
  children,
  density = 2,
  className,
  /** Fade the tiles up in sequence instead of printing the grid at once. */
  stagger = false,
}: {
  children: React.ReactNode;
  density?: 2 | 4;
  className?: string;
  stagger?: boolean;
}) {
  if (!stagger) return <div className={gridClass(density, className)}>{children}</div>;
  return (
    <Stagger className={gridClass(density, className)}>
      {Children.map(children, (child, i) => (
        <StaggerItem index={i}>{child}</StaggerItem>
      ))}
    </Stagger>
  );
}

/** Floor shown under a collection title, where a grid needs context. */
export function floorOf(slug: string): number {
  return marketStats(slug).floor;
}
