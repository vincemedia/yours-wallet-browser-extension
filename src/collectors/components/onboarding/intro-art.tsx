'use client';

import { useEffect, useState } from 'react';
import Image from '@/image';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight, Check, KeyRound, Lock, Tag } from 'lucide-react';
import { getCollection, traitStats } from '@/lib/data/collections';
import type { Collectible, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The intro's explainer art.
 *
 * Each card gets a miniature of the part of the app it is talking about, and
 * the miniature performs the claim rather than illustrating it: a deck fans
 * out, a half-finished set fills its own gaps, three measured trait shares,
 * a market cycling through the four things you can do in it, one phrase
 * deriving three decks. Built from divs and real thumbnails, so there is
 * nothing to download and the pictures inside are the actual collections.
 *
 * Tilted, all of them. Flat on, a wireframe of an interface is a picture of an
 * interface; turned a few degrees it is an object lying on the card, which is
 * the whole difference between a diagram and a thing.
 *
 * The simple loops live in `app/globals.css` as `wf-*`, and every one of them
 * is written so the un-animated state is the finished sketch: under
 * prefers-reduced-motion the animation is cut to a millisecond and what is
 * left is a static diagram that still makes the point. The two that cycle
 * through states use `motion`, which takes the same preference from the
 * `MotionConfig` at the root.
 *
 * Deliberately not real components. A real grid inside a 280px frame is a grid
 * with its own breakpoints, scroll container and data requirements; the point
 * here is the shape of the screen, which is three bars and a tile.
 *
 * Every picture in here loads eagerly. All five cards are in the document from
 * the start, so the default lazy loading defers four of them until you are
 * nearly on top of them — which on a screen you scroll through at speed means
 * arriving at a sketch of empty boxes and watching it fill. There are two
 * dozen thumbnails at 72px and this is the first thing anybody sees, so they
 * are worth fetching up front.
 *
 * `preload` is the wrong tool for it, by the Next 16 docs' own account: it
 * writes a <link> into the head and is meant for the one image that is the
 * LCP. Two dozen of those compete with each other and with the page. Eager is
 * the documented way to say "fetch this now, wherever it is".
 */

export type IntroArtKind = 'shelf' | 'gaps' | 'rarity' | 'trade' | 'keys';

/** A piece out of a named set, for a sketch that wants variety over fidelity. */
function pick(slug: string, at = 0): Collectible | undefined {
  const items = getCollection(slug)?.items;
  if (!items?.length) return undefined;
  return items[at % items.length];
}

export function IntroArt({ kind, collection }: { kind: IntroArtKind; collection: Collection }) {
  const items = collection.items;
  return (
    // One angle for all five, so the stack reads as five of the same thing.
    <div style={{ perspective: '1000px' }}>
      <div
        className="drop-shadow-[0_26px_40px_rgba(0,0,0,0.55)]"
        style={{
          transform: 'rotateX(9deg) rotateY(-11deg) rotate(1deg)',
          transformStyle: 'preserve-3d',
        }}
      >
        {kind === 'shelf' ? <ShelfArt items={items} /> : null}
        {kind === 'gaps' ? <GapsArt items={items} /> : null}
        {kind === 'rarity' ? <RarityArt collection={collection} /> : null}
        {kind === 'trade' ? <TradeArt /> : null}
        {kind === 'keys' ? <KeysArt /> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- primitives */

/** The frame every sketch sits in: a card of the app, at a quarter size. */
function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'relative w-[19.5rem] rounded-[1.3rem] border border-white/15 bg-white/[0.07] p-3.5 shadow-[0_22px_50px_-24px_rgba(0,0,0,0.8)] backdrop-blur-md',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Fetches pictures that are not on screen yet.
 *
 * Eager loading only helps an image that exists. The market sketch cycles
 * through four acts and mounts one at a time, so three of its collectibles are
 * first requested at the moment they animate in — you watch an empty box slide
 * across the frame. These are the same `Tile`s at the same `sizes`, so the URL
 * is the one the real tile will ask for and the real tile gets it from cache.
 */
function Warm({ items }: { items: (Collectible | undefined)[] }) {
  return (
    <span aria-hidden className="pointer-events-none absolute size-px overflow-hidden opacity-0">
      {/* A definite 1px box each: `fill` inside a parent with no resolved
          height is a console warning on every load, and a warning nobody
          needs is how the one that matters gets missed. */}
      {items.filter(Boolean).map((item) => (
        <Tile key={item!.id} item={item} className="size-px" />
      ))}
    </span>
  );
}

/** A line of text that is not worth setting. */
function Bar({ className }: { className?: string }) {
  return <span className={cn('block h-1.5 rounded-full bg-white/25', className)} />;
}

/** One collectible, at tile size. */
function Tile({ item, className, style }: { item?: Collectible; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      style={style}
      className={cn(
        'relative block aspect-square overflow-hidden rounded-[0.42rem] bg-white/10 ring-1 ring-white/15',
        className,
      )}
    >
      {item ? <Image src={item.thumb} alt="" fill sizes="72px" loading="eager" className="object-cover" /> : null}
    </span>
  );
}

/* ------------------------------------------------------- 1 · a deck, fanned */

function ShelfArt({ items }: { items: Collectible[] }) {
  // Five across the set rather than the first five: a run of consecutive
  // mints is five variations on one picture, and the point of a fan is that
  // every card in it is a different card.
  const five = items.filter((_, i) => i % 4 === 0).slice(0, 5);
  const mid = (five.length - 1) / 2;

  return (
    <Frame className="flex h-[10.5rem] items-center justify-center">
      <div className="relative h-full w-full">
        {five.map((item, i) => {
          const from = mid - i;
          return (
            <motion.span
              key={item.id}
              className="absolute top-1/2 left-1/2 block w-[5rem] origin-bottom"
              style={{ zIndex: five.length - Math.abs(from) }}
              // Square in a pile, then laid out, then back. The hold at both
              // ends is what makes it read as two states rather than as
              // something permanently in motion.
              initial={false}
              animate={{
                rotate: [0, (i - mid) * 13, (i - mid) * 13, 0],
                x: ['-50%', `calc(-50% + ${(i - mid) * 2.75}rem)`, `calc(-50% + ${(i - mid) * 2.75}rem)`, '-50%'],
                y: [
                  '-50%',
                  `calc(-50% + ${Math.abs(i - mid) * 0.34}rem)`,
                  `calc(-50% + ${Math.abs(i - mid) * 0.34}rem)`,
                  '-50%',
                ],
              }}
              // Fanned for most of the loop and square only briefly. The
              // stack is the "before", and a sketch that spends half its time
              // in the before is a sketch of the wrong half.
              transition={{
                duration: 6,
                times: [0, 0.17, 0.87, 1],
                ease: [0.22, 1, 0.36, 1],
                repeat: Infinity,
                delay: i * 0.04,
              }}
            >
              <span className="relative block aspect-[5/7] overflow-hidden rounded-[0.4rem] bg-white/10 shadow-[0_6px_14px_-6px_rgba(0,0,0,0.9)] ring-1 ring-white/20">
                <Image src={item.thumb} alt="" fill sizes="72px" loading="eager" className="object-cover" />
              </span>
            </motion.span>
          );
        })}
      </div>
    </Frame>
  );
}

/* ----------------------------------------------- 2 · a set, being finished */

/** Pockets on a sheet. */
const PER_SHEET = 8;

function GapsArt({ items }: { items: Collectible[] }) {
  // Spread across the set rather than off the front of it: the first eight
  // items of a set minted in order are eight near-identical pictures, and a
  // grid of those does not read as a set at all.
  const eight = items.filter((_, i) => i % 3 === 0).slice(0, PER_SHEET);
  const held = eight.slice(0, 5);
  const missing = eight.slice(5, 8);

  return (
    <Frame>
      <div className="grid grid-cols-4 gap-2">
        {held.map((item) => (
          <Tile key={item.id} item={item} />
        ))}
        {missing.map((item, i) => (
          <span key={item.id} className="relative block aspect-square">
            {/* The gap stays drawn under the thing that fills it: the claim is
                that the hole is visible, not that it is empty. */}
            <span className="absolute inset-0 rounded-[0.42rem] border border-dashed border-white/45" />
            <Tile
              item={item}
              className="wf-pop absolute inset-[2px]"
              style={{ animationDelay: `${0.25 + i * 0.3}s` }}
            />
          </span>
        ))}
      </div>

      <div className="mt-3.5 flex items-center gap-2.5">
        <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
          <span className="wf-grow absolute inset-0 origin-left rounded-full bg-white/70" />
        </span>
        <span
          className="wf-pop grid size-[1.1rem] shrink-0 place-items-center rounded-full bg-white text-black"
          style={{ animationDelay: '1.2s' }}
        >
          <Check className="size-3" strokeWidth={4} />
        </span>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------- 3 · rarity, measured */

function RarityArt({ collection }: { collection: Collection }) {
  // The real numbers off the real set. A made-up percentage on the card that
  // sells measured rarity would be the one dishonest pixel in the intro.
  //
  // Rarest, middling and commonest rather than the three rarest: three traits
  // nobody has are three bars of the same length, and the length is the point.
  const all = traitStats(collection.slug);
  const stats = [all[0], all[Math.floor(all.length / 2)], all[all.length - 1]].filter(Boolean);
  const item = collection.items[0];

  return (
    <Frame className="flex items-center gap-3.5">
      <Tile item={item} className="w-[4.4rem] shrink-0 rounded-[0.6rem]" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {stats.map((stat, i) => {
          const pct = stat.share * 100;
          return (
            <div key={`${stat.name}-${stat.value}`} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[0.58rem] font-semibold text-white/75">
                  <span className="tracking-[0.08em] text-white/40 uppercase">{stat.name} </span>
                  {stat.value}
                </span>
                <span className="shrink-0 text-[0.58rem] font-bold text-white tabular-nums">
                  {pct < 1 ? pct.toFixed(1) : Math.round(pct)}%
                </span>
              </div>
              <span className="relative block h-1 overflow-hidden rounded-full bg-white/12">
                {/* The same mapping the real trait row uses, so the sketch is
                    not making a prettier claim than the screen it is of. */}
                <span
                  className="wf-grow absolute inset-y-0 left-0 origin-left rounded-full bg-white/80"
                  style={{
                    width: `${Math.max(3, Math.min(100, pct))}%`,
                    animationDelay: `${i * 0.16}s`,
                  }}
                />
              </span>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}

/* -------------------------------------------- 4 · the market, all four ways */

/**
 * Four things you can do with a collectible, in a loop.
 *
 * The card's line names all of them, and a sketch that only ever showed one
 * was quietly saying the other three were somewhere else. Each scene borrows
 * from a different set, so the loop also says this is a market rather than a
 * shelf: the thing changing hands is never the same thing twice.
 */
const DEALS = [
  { key: 'swap', label: 'Swap' },
  { key: 'buy', label: 'Buy' },
  { key: 'sell', label: 'Sell' },
  { key: 'offer', label: 'Offers' },
] as const;

/** Deepest bid first, the way a book reads. */
const DEPTH = [86, 64, 47];

function TradeArt() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setAt((n) => (n + 1) % DEALS.length), 3000);
    return () => window.clearInterval(id);
  }, []);

  const deal = DEALS[at];
  // One set per act. Picked by hand rather than at random: these are the four
  // that look least alike at thumbnail size.
  const mine = pick('counterfeit-rares', 3);
  const theirs = pick('grand-tardinians', 2);
  const bought = pick('twetch', 5);
  const sold = pick('patent-fortress', 7);
  const wanted = pick('pixelious-sentinels', 1);

  return (
    <Frame className="flex h-[10.5rem] flex-col">
      <Warm items={[mine, theirs, bought, sold, wanted]} />
      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={deal.key}
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            {deal.key === 'swap' ? (
              <div className="relative flex w-full items-center justify-center">
                <motion.span
                  className="absolute left-4 z-10 block w-[3.6rem]"
                  animate={{ x: [0, 76, 76, 0], y: [0, -16, 0, 0], rotate: [-4, 5, 4, -4] }}
                  transition={{ duration: 2.6, times: [0, 0.4, 0.62, 1], repeat: Infinity }}
                >
                  <Tile item={mine} className="aspect-[5/7] rounded-[0.5rem]" />
                </motion.span>
                <motion.span
                  className="absolute right-4 block w-[3.6rem]"
                  animate={{ x: [0, -76, -76, 0], y: [0, 16, 0, 0], rotate: [4, -5, -4, 4] }}
                  transition={{ duration: 2.6, times: [0, 0.4, 0.62, 1], repeat: Infinity }}
                >
                  <Tile item={theirs} className="aspect-[5/7] rounded-[0.5rem]" />
                </motion.span>
                <span className="grid size-7 place-items-center rounded-full bg-white/15 text-white/80 ring-1 ring-white/20">
                  <ArrowLeftRight className="size-3.5" />
                </span>
              </div>
            ) : null}

            {deal.key === 'buy' ? (
              <div className="flex items-center gap-4">
                <Tile item={bought} className="w-[4.2rem] rounded-[0.5rem]" />
                <div className="flex w-[7rem] flex-col gap-2">
                  <Bar className="w-14" />
                  <span className="flex items-center gap-1.5 text-[0.62rem] font-bold text-white tabular-nums">
                    <Tag className="size-3 text-white/60" />
                    0.0412
                  </span>
                  {/* The button filling is the purchase: a price with a bar
                      under it is a price, and a price with a bar going across
                      it is somebody buying. */}
                  <span className="relative h-5 overflow-hidden rounded-full bg-white/15">
                    <motion.span
                      className="absolute inset-y-0 left-0 rounded-full bg-white"
                      animate={{ width: ['12%', '100%', '100%'] }}
                      transition={{
                        duration: 2.6,
                        times: [0, 0.55, 1],
                        repeat: Infinity,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                    <span className="absolute inset-0 grid place-items-center text-[0.56rem] font-bold text-black">
                      Buy
                    </span>
                  </span>
                </div>
              </div>
            ) : null}

            {deal.key === 'sell' ? (
              <div className="flex items-center gap-4">
                <motion.span
                  className="block w-[4.2rem]"
                  animate={{ x: [0, 10, 0], opacity: [1, 0.25, 1] }}
                  transition={{ duration: 2.6, times: [0, 0.6, 1], repeat: Infinity }}
                >
                  <Tile item={sold} className="rounded-[0.5rem]" />
                </motion.span>
                <div className="flex w-[7rem] flex-col gap-1.5">
                  <Bar className="w-10" />
                  {/* What arrives, arriving. */}
                  <motion.span
                    className="text-[0.95rem] leading-none font-bold text-white tabular-nums"
                    animate={{ opacity: [0, 1, 1], y: [8, 0, 0] }}
                    transition={{ duration: 2.6, times: [0, 0.45, 1], repeat: Infinity }}
                  >
                    +0.0693
                  </motion.span>
                  <span className="text-[0.56rem] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Sold into a bid
                  </span>
                </div>
              </div>
            ) : null}

            {deal.key === 'offer' ? (
              <div className="flex items-center gap-4">
                <Tile item={wanted} className="w-[4.2rem] rounded-[0.5rem]" />
                <div className="flex w-[7rem] flex-col gap-1.5">
                  {DEPTH.map((width, i) => (
                    <motion.span
                      key={width}
                      className="flex items-center gap-2"
                      animate={{ opacity: [0, 1, 1], x: [10, 0, 0] }}
                      transition={{
                        duration: 2.6,
                        times: [0, 0.3 + i * 0.12, 1],
                        repeat: Infinity,
                      }}
                    >
                      <span className="h-1.5 rounded-full bg-white/60" style={{ width: `${width}%` }} />
                    </motion.span>
                  ))}
                  <span className="mt-0.5 text-[0.56rem] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Standing bids
                  </span>
                </div>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* The four names, with the one on screen lit. The loop is the point, so
          it says what it is cycling through rather than leaving you to notice. */}
      <div className="flex shrink-0 items-center justify-between gap-1 pt-1">
        {DEALS.map((d) => (
          <span
            key={d.key}
            className={cn(
              'text-[0.56rem] font-semibold tracking-[0.08em] uppercase transition-colors duration-[var(--dur-base)]',
              d.key === deal.key ? 'text-white' : 'text-white/30',
            )}
          >
            {d.label}
          </span>
        ))}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------ 5 · one phrase, n decks */

/**
 * Three decks, and three different sets in them.
 *
 * The decks are for different jobs, so they hold different things: three
 * thumbnails off one set would be three decks that are the same deck with
 * three names.
 */
const DECKS = [
  { name: 'trade', slug: 'twetch' },
  { name: 'grails', slug: 'grand-tardinians' },
  { name: 'shows', slug: 'counterfeit-rares' },
];

function KeysArt() {
  return (
    <Frame className="flex flex-col items-center gap-2.5">
      <span className="flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 ring-1 ring-white/20">
        <KeyRound className="size-3.5 text-white/80" />
        <span className="text-[0.58rem] font-semibold tracking-wide text-white/70">one phrase</span>
      </span>

      {/* Three legs down to three decks, with something travelling down each
          one. A fan would read as decoration; a bracket reads as derivation,
          which is what this actually is. */}
      <span aria-hidden className="relative h-4 w-[11rem]">
        <span className="absolute inset-x-[8%] top-1.5 h-px bg-white/25" />
        <span className="absolute top-0 left-1/2 h-1.5 w-px -translate-x-1/2 bg-white/25" />
        {[8, 50, 92].map((x, i) => (
          <span key={x} className="absolute top-1.5" style={{ left: `${x}%` }}>
            <span className="block h-2.5 w-px bg-white/25" />
            <span
              className="wf-drop absolute -top-px -left-[1.5px] block size-1 rounded-full bg-white"
              style={{ animationDelay: `${i * 0.5}s` }}
            />
          </span>
        ))}
      </span>

      <div className="flex w-full items-end justify-center gap-2">
        {DECKS.map((deck, i) => (
          <span
            key={deck.name}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[0.6rem] bg-white/[0.07] p-2 ring-1 ring-white/15"
          >
            <Tile item={pick(deck.slug, i * 3)} className="w-full" />
            <span className="truncate text-[0.54rem] font-semibold text-white/60">{deck.name}</span>
            {/* One on each, in turn. The claim is that nothing moves out of
                any of them without you, and a lock on the middle deck was
                quietly saying it about one. */}
            <span
              className="wf-pop absolute -top-1.5 -right-1.5 grid size-[1.1rem] place-items-center rounded-full bg-white text-black"
              style={{ animationDelay: `${0.5 + i * 0.28}s` }}
            >
              <Lock className="size-2.5" strokeWidth={3} />
            </span>
          </span>
        ))}
      </div>
    </Frame>
  );
}
