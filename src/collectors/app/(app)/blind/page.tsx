'use client';

import { useMemo, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowUpRight, ChevronRight, Shuffle, TrendingDown, TrendingUp } from 'lucide-react';
import { Confetti } from '@/components/confetti';
import { Rays, Sparkles } from '@/components/collectible/reveal-fx';
import { squareArt } from '@/components/collectible/thumb';
import { RarityDot } from '@/components/collectible/trait-mark';
import { SwapPickSheet } from '@/components/market/swap-pick-sheet';
import { FoilStrip } from '@/components/collectible/foil-strip';
import { fitArt, TORN } from '@/lib/pack-tear';
import { GiftWrap, WrapFace, type WrapPhase } from '@/components/send/gift-wrap';
import { Screen } from '@/components/shell/screen';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { drawFor, SWAP_FEE_BSV, swappable } from '@/lib/data/blind';
import { copiesOf, doublesOf } from '@/lib/data/doubles';
import { getCollection } from '@/lib/data/collections';
import { askingPrice, usd } from '@/lib/data/market';
import { formatUsd, ordinal } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Blind Swap.
 *
 * Put one in, take one out. The product is the not knowing, so the screen is
 * built around the one moment that matters — the pack coming back sealed and
 * opening itself — and everything before it is as short as it can be: pick a
 * card, press the button.
 *
 * The draw is banded in lib/data/blind.ts rather than here. What the screen
 * owes you is that the band is visible before you commit: you can see what you
 * are putting in and what it is worth, and the result tells you plainly whether
 * you came out ahead. A swap that hides the arithmetic is a swap nobody makes
 * twice.
 */

type Stage = 'picking' | 'wrapping' | 'swapping' | 'revealed';

/**
 * The beats, in milliseconds from pressing the button.
 *
 * The card you put in is wrapped before it goes anywhere — the same foil, the
 * same zip up the seam, the same turn as a gift-wrapped send — and only then
 * does it drop into the pile. It used to simply fade out on its way down,
 * which said nothing about what the pile does with it; wrapping it says the
 * thing the whole screen is about, which is that what goes in is sealed and
 * what comes back is sealed, and neither of you sees the other's.
 */
const WRAP_IN = 60;
const WRAP_SEAL = 700;
const WRAP_TURN = 960;
const DROP = 1280;
const RETURN = 2420;
const TEAR = 3180;

export default function BlindSwapPage() {
  const account = useAccount();
  const swap = useApp((s) => s.swap);
  const swaps = useApp((s) => s.swaps);

  const [stage, setStage] = useState<Stage>('picking');
  const [givenId, setGivenId] = useState<string | null>(null);
  const [got, setGot] = useState<Collectible | null>(null);
  const [torn, setTorn] = useState(false);
  const [wrapPhase, setWrapPhase] = useState<WrapPhase>('open');
  const [picking, setPicking] = useState(false);

  const mine = useMemo(() => swappable(account.ownedIds), [account.ownedIds]);
  /**
   * What is in the slot before you touch anything.
   *
   * A spare, if this deck has one. Opening on the only copy of something is
   * opening on the one card nobody would choose, and the first thing anybody
   * does is change it — so the default should be the answer most people were
   * going to give anyway.
   */
  const spares = doublesOf(
    account.id,
    mine.map((i) => i.id),
  );
  const given = mine.find((i) => i.id === givenId) ?? spares[0] ?? mine[0];
  const gotCollection = got ? getCollection(got.collection) : undefined;
  const givenCollection = given ? getCollection(given.collection) : undefined;

  const gave = given ? usd(askingPrice(given)) : 0;
  const gained = got ? usd(askingPrice(got)) : 0;
  const better = gained >= gave;

  function go() {
    if (!given) return;
    const drawn = drawFor(given, account.ownedIds, swaps);
    if (!drawn) {
      toast.error('Nothing left to swap into', {
        description: 'You already hold everything in the band.',
      });
      return;
    }

    // Wrapped first, then dropped, then the pile does its work.
    setStage('wrapping');
    setWrapPhase('open');
    window.setTimeout(() => setWrapPhase('closing'), WRAP_IN);
    window.setTimeout(() => setWrapPhase('sealed'), WRAP_SEAL);
    window.setTimeout(() => setWrapPhase('turned'), WRAP_TURN);
    window.setTimeout(() => setStage('swapping'), DROP);
    // The pack comes back sealed and opens itself, which is the whole trick:
    // a reveal you have to tap for is a reveal somebody has already told you
    // the answer to.
    window.setTimeout(() => setGot(drawn), RETURN);
    window.setTimeout(() => setTorn(true), TEAR);
    window.setTimeout(() => {
      swap(account.id, { gaveId: given.id, gotId: drawn.id, feeBsv: SWAP_FEE_BSV });
      setStage('revealed');
    }, TEAR + 500);
  }

  function again() {
    setStage('picking');
    setGot(null);
    setTorn(false);
    setWrapPhase('open');
    setGivenId(null);
  }

  if (!mine.length) {
    return (
      <Screen back="/market" title="Blind Swap" eyebrow="Put one in, take one out">
        <p className="px-6 pt-20 text-center text-[0.9rem] text-pretty text-muted-foreground">
          Nothing to put in yet. Buy or claim one thing and the pile will take it.
        </p>
      </Screen>
    );
  }

  return (
    <Tint stops={got?.palette.stops ?? given?.palette.stops} intensity={0.75}>
      <div className="min-h-dvh bg-[var(--tint-bg)]">
        <Screen
          back="/market"
          title="Blind Swap"
          eyebrow={stage === 'revealed' ? 'You came out with' : 'Put one in, take one out'}
        >
          <div className="flex flex-col gap-5 px-4 pt-2">
            <div className="relative flex h-[21rem] items-center justify-center">
              <Machine given={given} got={got} stage={stage} torn={torn} wrapPhase={wrapPhase} />
              {stage === 'revealed' && got ? <Confetti seed={got.id} /> : null}
            </div>

            <AnimatePresence mode="wait">
              {stage === 'revealed' && got ? (
                <motion.div
                  key="result"
                  className="flex flex-col gap-3"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                >
                  <div className="text-center">
                    <p className="text-[0.72rem] text-[var(--tint-muted-foreground)]">{gotCollection?.name}</p>
                    <h2 className="text-display text-[1.5rem] leading-tight text-balance">{got.shortName}</h2>
                    <p className="mt-1 flex items-center justify-center gap-2 text-[0.78rem] text-[var(--tint-muted-foreground)]">
                      {got.rarityLabel ? (
                        <span className="flex items-center gap-1.5">
                          <RarityDot label={got.rarityLabel} className="size-5" />
                          {got.rarityLabel}
                        </span>
                      ) : null}
                      <span className="tabular-nums">{ordinal(got.rank)} rarest</span>
                    </p>
                  </div>

                  {/* The arithmetic, plainly. */}
                  <dl className="flex items-center justify-between gap-3 rounded-[1.4rem] bg-[var(--tint-surface)] px-4 py-3">
                    <Side label="You put in" item={given} value={gave} />
                    <span
                      className={cn(
                        'flex shrink-0 items-center gap-1 text-[0.82rem] font-bold tabular-nums',
                        better ? 'text-positive' : 'text-destructive',
                      )}
                    >
                      {better ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                      {better ? '+' : '−'}
                      {formatUsd(Math.abs(gained - gave))}
                    </span>
                    <Side label="You took out" item={got} value={gained} align="right" />
                  </dl>

                  <div className="flex gap-2">
                    <Button variant="secondary" size="xl" className="flex-1" onClick={again}>
                      <Shuffle className="size-4" />
                      Again
                    </Button>
                    <Button variant="brand" size="xl" className="flex-[1.3]" asChild>
                      <Link href={`/collectible/${encodeURIComponent(got.id)}`}>
                        Inspect
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              ) : stage === 'picking' ? (
                <motion.div
                  key="pick"
                  className="flex flex-col gap-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {/* One row saying what is going in, and a sheet to change it.
                      You are giving a thing away: the decision wants the set,
                      the rank and the price, not twenty-four thumbnails. */}
                  <div>
                    <p className="mb-2 px-0.5 text-[0.78rem] font-medium text-[var(--tint-muted-foreground)]">
                      What are you putting in?
                    </p>
                    <button
                      type="button"
                      onClick={() => setPicking(true)}
                      className="flex w-full items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-2.5 pr-4 text-left transition-[filter] hover:brightness-110"
                    >
                      {given ? (
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                          <Image src={given.thumb} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.92rem] leading-tight font-semibold">
                          {given?.shortName ?? 'Pick one'}
                        </span>
                        <span className="mt-0.5 block truncate text-[0.72rem] text-[var(--tint-muted-foreground)]">
                          {givenCollection?.name}
                          {given && copiesOf(account.id, given.id) > 1
                            ? ` · you hold ${copiesOf(account.id, given.id)}`
                            : null}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[0.88rem] leading-none font-bold tabular-nums">
                          {formatUsd(gave)}
                        </span>
                        <span className="mt-1 block text-[0.68rem] text-[var(--tint-muted-foreground)]">Change</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-[var(--tint-muted-foreground)]" />
                    </button>
                  </div>

                  <Button variant="brand" size="xl" className="w-full" disabled={!given} onClick={go}>
                    <Shuffle className="size-4" />
                    Go in blind · 10¢
                  </Button>
                  <p className="px-1 text-center text-[0.72rem] text-balance text-[var(--tint-muted-foreground)]">
                    {`You get something worth roughly what ${given?.shortName ?? 'yours'} is worth. Which one is nobody\u2019s choice.`}
                  </p>
                </motion.div>
              ) : (
                <motion.p
                  key="working"
                  className="pb-2 text-center text-[0.82rem] text-[var(--tint-muted-foreground)]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {got ? 'Something came back…' : stage === 'wrapping' ? 'Sealing it up…' : 'Into the pile…'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </Screen>

        <SwapPickSheet
          open={picking}
          onOpenChange={setPicking}
          items={mine}
          chosenId={given?.id}
          onChoose={(item) => setGivenId(item.id)}
        />
      </div>
    </Tint>
  );
}

function Side({
  label,
  item,
  value,
  align = 'left',
}: {
  label: string;
  item?: Collectible;
  value: number;
  align?: 'left' | 'right';
}) {
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col', align === 'right' && 'items-end')}>
      <span className="truncate text-[0.62rem] tracking-wide text-[var(--tint-muted-foreground)] uppercase">
        {label}
      </span>
      <span className="flex items-center gap-1.5">
        {align === 'right' ? null : <Thumb item={item} />}
        <span className="truncate text-[0.88rem] font-bold tabular-nums">{formatUsd(value)}</span>
        {align === 'right' ? <Thumb item={item} /> : null}
      </span>
    </div>
  );
}

function Thumb({ item }: { item?: Collectible }) {
  if (!item) return null;
  return (
    <span className="relative size-6 shrink-0 overflow-hidden rounded-md">
      <Image src={item.thumb} alt="" fill sizes="24px" className="object-cover" />
    </span>
  );
}

/**
 * The pile itself.
 *
 * Your card goes down into it, the pile shuffles, and a sealed pack comes back
 * up — then tears itself in half and the halves fall away. Nothing here is a
 * machine with a lever: the metaphor is a shoebox at the back of a card shop,
 * and the only moving parts are the cards.
 */
/** The wrapper on this screen, and the gap inside it, in pixels. */
const WRAPPER = { width: 120, height: 160 };
const SLOT = { width: 104, height: 133 };

/** How big the card is while the wrapper is still coming off it. */
const INSIDE = 0.82;

function Machine({
  given,
  got,
  stage,
  torn,
  wrapPhase,
}: {
  given?: Collectible;
  got: Collectible | null;
  stage: Stage;
  torn: boolean;
  wrapPhase: WrapPhase;
}) {
  const working = stage !== 'picking';
  // The gap inside the wrapper, and where the artwork settles once it is out
  // of it: its own proportions, inside the box the pack was standing in.
  // Out of the wrapper entirely, which is when it takes its own size.
  const out = stage === 'revealed';
  const gotSquare = got ? squareArt(got) : false;
  const gotShape = got ? fitArt(got, WRAPPER) : SLOT;

  return (
    <div className="relative flex h-full w-full items-center justify-center" style={{ perspective: 1200 }}>
      {/* The glow under it all, which is the only thing that says this is an
          event rather than a form. */}
      <motion.span
        aria-hidden
        className="absolute size-56 rounded-full blur-3xl"
        style={{ background: 'var(--tint-gradient)' }}
        animate={{ opacity: working ? [0.2, 0.55, 0.3] : 0.18, scale: working ? 1.1 : 1 }}
        transition={{ duration: 1.6, repeat: working ? Infinity : 0, ease: 'easeInOut' }}
      />

      {/* The empty wrapper waiting behind, leaning the other way. Before you
          press anything the screen has to say what the trade is: this card
          goes into that pack and something else comes out of it. One picture
          of a card on its own says nothing at all. */}
      <AnimatePresence>
        {!working && !got ? (
          <motion.span
            key="empty"
            aria-hidden
            className="absolute block h-40 w-[7.5rem] drop-shadow-[0_16px_28px_rgba(0,0,0,0.8)]"
            initial={{ opacity: 0, x: 20, rotate: 0 }}
            animate={{ opacity: 0.92, x: 44, rotate: 9 }}
            // Into the middle as it goes, rather than off to the side: the
            // wrapper is not leaving, it is closing over the card. What it
            // hands over to is the foil on the card itself.
            exit={{ opacity: 0, x: 0, rotate: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 190, damping: 22 }}
          >
            <WrapFace />
          </motion.span>
        ) : null}
      </AnimatePresence>

      {/* What you put in, wrapped on the way in.
          One element for both beats, because they are one gesture: the card
          sits out to the left while you are choosing, swings to the middle
          when you commit, takes the foil, turns, and drops. Handing it off to
          a second component at the moment the foil arrives would mean two
          cards in the same place for a frame, which is exactly the frame
          anybody watching is looking at. */}
      <AnimatePresence>
        {given && stage !== 'swapping' && !got ? (
          <motion.div
            key="given"
            className="absolute h-40 w-[7.5rem]"
            initial={{ opacity: 0, y: -10, scale: 0.94, x: -26, rotate: -8 }}
            animate={
              stage === 'picking'
                ? { opacity: 1, x: -26, y: 0, scale: 1, rotate: -8 }
                : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }
            }
            // Into the pile, with weight on it.
            exit={{
              opacity: 0,
              y: 150,
              scale: 0.56,
              rotate: -7,
              transition: { duration: 0.44, ease: [0.5, 0, 0.9, 0.4] },
            }}
            transition={{ type: 'spring', stiffness: 210, damping: 24 }}
          >
            <GiftWrap item={given} phase={wrapPhase} className="size-full" />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* The shuffle: three blanks going past where yours went. */}
      <AnimatePresence>
        {stage === 'swapping' && !got
          ? [0, 1, 2].map((i) => (
              <motion.span
                key={`shuffle-${i}`}
                aria-hidden
                className="absolute block h-40 w-[7.5rem] overflow-hidden rounded-2xl opacity-80 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)]"
                initial={{ opacity: 0, y: 70, scale: 0.7, rotate: 0 }}
                animate={{
                  opacity: [0, 0.9, 0],
                  y: [70, -12, -90],
                  scale: [0.7, 1, 0.8],
                  rotate: [0, i % 2 ? 11 : -11, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.62, delay: 0.12 + i * 0.2, ease: 'easeOut' }}
              >
                <WrapFace />
              </motion.span>
            ))
          : null}
      </AnimatePresence>

      {/* What came back. Sealed, turned, then not.

          The same opening as everywhere else in the app, at the size this
          screen has room for: two flips so you are shown the pack rather
          than handed it, the strip off the top, light and sparks out of the
          gap, the body sliding away downward, and the card settling into its
          own proportions. A second vocabulary for the same event — the old
          brand-gradient flash — only taught people that these were two
          different things. */}
      <AnimatePresence>
        {got ? (
          <motion.div
            key="got"
            className="absolute flex h-40 w-[7.5rem] items-center justify-center"
            style={{ perspective: 900 }}
            initial={{ opacity: 0, y: 70, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 190, damping: 20 }}
          >
            {/* What was inside: the shape of the gap until it is out of it. */}
            <motion.div
              className={cn(
                'relative',
                gotSquare
                  ? 'rounded-xl shadow-[0_22px_50px_-20px_rgba(0,0,0,0.9)]'
                  : 'drop-shadow-[0_16px_28px_rgba(0,0,0,0.85)]',
              )}
              // Nothing of it until the strip has gone: it sits behind a pack
              // that turns, and a pack edge-on is a pack you can see straight
              // past, which showed the card a full second before anything was
              // opened.
              //
              // Then small while the wrapper falls away, and up to its own
              // size once it is the only thing left — the card coming out of
              // the pack rather than being uncovered where it stood.
              initial={{ opacity: 0, scale: INSIDE, width: SLOT.width, height: SLOT.height }}
              animate={
                out
                  ? { opacity: 1, scale: 1, width: gotShape.width, height: gotShape.height }
                  : torn
                    ? { opacity: 1, scale: INSIDE, width: SLOT.width, height: SLOT.height }
                    : { opacity: 0, scale: INSIDE, width: SLOT.width, height: SLOT.height }
              }
              transition={{
                default: { type: 'spring', stiffness: 170, damping: 24, delay: out ? 0 : 0.2 },
                // Up under the pack as it lets go, not on a spring: a spring
                // carrying opacity is most of a second of nothing there.
                opacity: { duration: 0.24, delay: torn ? 0.3 : 0, ease: [0.4, 0, 0.2, 1] },
              }}
            >
              <Image
                src={got.thumb}
                alt=""
                fill
                sizes="180px"
                className={cn('object-contain', gotSquare && 'rounded-xl')}
              />
            </motion.div>

            {/* The wrapper. Two flips on its own axis before it comes apart,
                with a whole back: the front of a sealed pack is the strip
                and the body together, so a back clipped to the body alone is
                the back of one that has already been opened. */}
            <motion.div
              className="absolute inset-0"
              style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 360 }}
              transition={{ duration: 0.62, ease: [0.65, 0, 0.35, 1] }}
            >
              <FoilStrip torn={torn}>
                <WrapFace />
              </FoilStrip>

              <motion.span
                aria-hidden
                className="absolute inset-0 block"
                style={{
                  clipPath: TORN,
                  WebkitClipPath: TORN,
                  backfaceVisibility: 'hidden',
                }}
                animate={torn ? { y: 240, rotate: 5, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
                transition={{
                  duration: 0.7,
                  delay: torn ? 0.44 : 0,
                  ease: [0.4, 0, 0.2, 1],
                  // Gone before it is anywhere near the buttons.
                  opacity: { duration: 0.26, delay: torn ? 0.5 : 0, ease: 'linear' },
                }}
              >
                <WrapFace />
              </motion.span>

              <span
                aria-hidden
                className="absolute inset-0 block brightness-[0.72]"
                style={{
                  clipPath: torn ? TORN : undefined,
                  WebkitClipPath: torn ? TORN : undefined,
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              >
                <WrapFace line="" />
              </span>
            </motion.div>

            {/* What comes out of the gap. */}
            <AnimatePresence>
              {torn ? (
                <motion.span
                  key="spill"
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-5 h-16 rounded-full blur-2xl"
                  style={{ background: 'var(--tint-gradient)' }}
                  initial={{ opacity: 0, scaleY: 0.4 }}
                  animate={{ opacity: [0, 0.8, 0], scaleY: [0.4, 1.2, 0.8] }}
                  transition={{ duration: 1, delay: 0.26 }}
                />
              ) : null}
              {torn ? <Rays key="rays" className="-top-[5.2rem] -right-8 -left-8 h-[6.2rem]" delay={0.24} /> : null}
              {torn ? (
                <span key="sparks" aria-hidden className="pointer-events-none absolute inset-x-0 top-4 block h-0">
                  <Sparkles seed={got.id} from="below" count={8} delay={0.26} />
                </span>
              ) : null}
            </AnimatePresence>

            {torn ? <Sparkles seed={`${got.id}:out`} from="around" count={5} delay={0.5} /> : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
