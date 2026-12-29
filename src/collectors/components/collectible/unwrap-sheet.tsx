'use client';

import { useEffect, useState } from 'react';
import Link from '@/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Sparkles as SparkleIcon } from 'lucide-react';
import Image from '@/image';
import { Rays, Sparkles } from '@/components/collectible/reveal-fx';
import { squareArt } from '@/components/collectible/thumb';
import { Confetti } from '@/components/confetti';
import { RarityDot } from '@/components/collectible/trait-mark';
import { WrapFace } from '@/components/send/gift-wrap';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Tint } from '@/components/tint';
import { getCollection } from '@/lib/data/collections';
import { FoilStrip } from '@/components/collectible/foil-strip';
import { fitArt, TORN } from '@/lib/pack-tear';
import { formatUsd, ordinal } from '@/lib/format';
import { askingPrice, usd } from '@/lib/data/market';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Opening one.
 *
 * A pack is torn, not unlocked. The strip comes off the top the way it does on
 * a real one — along the crimp, in one go, and never straight — and then the
 * pack slides down off what was inside it, which is the only direction that
 * reads as taking a card out rather than making one appear.
 *
 * The tear is a gesture before it is a button: you can pull the top of the
 * pack and it opens, and the button is there for anybody who would rather tap.
 *
 * And then it waits. The card is the whole reason any of this exists, so the
 * sheet does not hurry past it to a pair of buttons — the pack leaves, the
 * card grows into the space it left, the numbers arrive after it, and nothing
 * closes until you say so. Scrolling down or tapping the card is the way out,
 * because by then your thumb is on the card.
 *
 * The opening itself is cut like one worth watching, and the cut is a camera
 * move as much as it is an animation:
 *
 *   turning  the pack spins twice on its own axis, easing in and out of the
 *            turn rather than starting at full speed, while the camera pushes
 *            gently in — a thing held up and turned over is a thing being
 *            shown to you rather than a graphic being dismissed
 *   opening  the camera goes right in on the crimp, so the strip comes off in
 *            close-up and the light and the sparks come out of a gap you can
 *            see the edge of. Then the pack slides away downward off what was
 *            inside it
 *   out      the camera pulls back out as the card settles into the space the
 *            pack left, and the sparkles stay with it
 *
 * Under two and a half seconds end to end. Longer than that and the second
 * pack is a chore; shorter and the card arrives before anybody has looked up.
 */

type Stage = 'sealed' | 'turning' | 'opening' | 'out';

/** The beats, in milliseconds from the tear. */
const TURN = 1040;
const OPEN = 900;

/**
 * How long the next pack sits there before it opens itself.
 *
 * "Open another" is a sentence about opening, not about being handed a
 * second wrapped thing to press a second button on. Long enough to register
 * that a new pack has arrived, short enough that nobody reaches for it.
 */
const AGAIN = 220;

/**
 * Two flips: front, back, front. Not two whole revolutions, which is four
 * times past you and reads as a spin rather than as being shown something.
 */
const FLIPS = 360;

/**
 * The turn is over before the tear begins.
 *
 * Short of the beat it belongs to on purpose. A pack still settling while the
 * strip comes off is a pack being opened mid-spin, and the last few degrees
 * of an eased turn are the slowest and the most visible ones.
 */
const SPIN = TURN - 150;

/**
 * The camera, as three numbers.
 *
 * `PUSH` is the drift inwards while the pack turns, small enough to be felt
 * rather than seen. `CLOSE` is the shot on the tear itself, and `CLOSE_Y`
 * carries the crimp down towards the middle of the frame as it arrives —
 * magnifying without reframing leaves the thing you have zoomed in on sitting
 * up under the title, which is a bigger picture rather than a closer look.
 */
const PUSH = 1.08;
const CLOSE = 1.52;
const CLOSE_Y = 54;

/** The tear line, a tenth of the way down. Also where the camera points. */
const CRIMP = '50% 10%';

/**
 * How big the card is while the pack is still coming off it.
 *
 * Small, because the camera is still right in on the crimp at that point and
 * everything it draws is half again as big as it will end up. A card held at
 * its full size through the close-up is a card that *shrinks* as the camera
 * pulls back, which is the wrong way round for the one thing you have just
 * been given. Deep in the pack, then out and up to its own size.
 */
const INSIDE = 0.65;

/** The stage, in pixels: 11rem by 17.5rem. */
const STAGE_W = 176;
const STAGE_H = 280;
/** The gap inside the pack, which is the shape of the thing while it is in it. */
const SLOT_W = STAGE_W - 24;
const SLOT_H = STAGE_H - 48;

/**
 * The three beats, scheduled.
 *
 * Out here rather than inside the component so the effect that opens the
 * next pack and the hand that tears this one run the same chain, and so
 * neither has to list a function that changes every render as a dependency.
 */
function openIt(setStage: (stage: Stage) => void, unwrapIt: () => void) {
  setStage('turning');
  window.setTimeout(() => setStage('opening'), TURN);
  // The card is yours the moment the pack is open, not when the sheet is
  // dismissed — close it early and you keep what you tore into.
  window.setTimeout(() => {
    unwrapIt();
    setStage('out');
  }, TURN + OPEN);
}

export function UnwrapSheet({
  item,
  open,
  onOpenChange,
  onNext,
}: {
  item: Collectible;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Move on to the next sealed one. Given only when there is one, which is
   * what turns the primary button from an exit into the thing you came to do.
   */
  onNext?: () => void;
}) {
  const account = useAccount();
  const unwrap = useApp((s) => s.unwrap);
  const [stage, setStage] = useState<Stage>('sealed');
  /** Set by "Open another": the next pack opens itself. */
  const [again, setAgain] = useState(false);

  const collection = getCollection(item.collection);
  // What came out is not always a card. A square render fills its box and
  // keeps the rounding, because the corners are the artwork's; anything else
  // is shown whole with its own corners, and the shadow goes on the picture
  // rather than on the box it is sitting in.
  const square = squareArt(item);
  // Where the artwork settles once the pack has gone: its own proportions,
  // inside the stage the pack was standing in.
  const shape = fitArt(item, { width: STAGE_W, height: STAGE_H });

  useEffect(() => {
    if (open) return;
    // Sealed again for the next one, once the sheet is out of sight.
    const t = window.setTimeout(() => setStage('sealed'), 320);
    return () => window.clearTimeout(t);
  }, [open]);

  /**
   * The pack you asked for, opening.
   *
   * Waits for the swap to land — the stage is sealed and `item` is the new
   * one by the time this runs — so the beats and the card they end on both
   * belong to the pack in front of you rather than to the one you just had.
   */
  useEffect(() => {
    if (!again || stage !== 'sealed') return;
    const t = window.setTimeout(() => {
      setAgain(false);
      openIt(setStage, () => unwrap(account.id, item.id));
    }, AGAIN);
    return () => window.clearTimeout(t);
  }, [again, stage, item.id, account.id, unwrap]);

  function tear() {
    if (stage !== 'sealed') return;
    openIt(setStage, () => unwrap(account.id, item.id));
  }

  const turning = stage === 'turning';
  const torn = stage === 'opening' || stage === 'out';

  /**
   * Out by scrolling, once there is something to scroll away from.
   *
   * The same gesture the opened card uses everywhere else in the app, so
   * nobody has to learn a second one — and the tap on the card is for the
   * thumb that is already there.
   */
  function onWheel(e: React.WheelEvent) {
    if (stage === 'out' && e.deltaY > 10) onOpenChange(false);
  }

  return (
    <Tint stops={item.palette.stops} intensity={0.85}>
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={stage === 'out' ? item.shortName : 'A pack for you'}
        description={
          stage === 'out' ? (collection?.name ?? undefined) : 'Somebody sent this wrapped. Pull the top to open it.'
        }
      >
        <div className="flex flex-col gap-4" onWheel={onWheel}>
          {/* z-0 against the controls below: the pack leaves downward, and
              on its way out it used to cross over the buttons and then over
              the bottom edge of the sheet itself, which put a pack on the
              page behind. It goes behind them now, and it is gone before it
              gets that far. */}
          <div className="relative z-0 flex h-[min(19rem,50dvh)] items-center justify-center">
            {stage === 'out' ? <Confetti seed={item.id} /> : null}

            {/* The light behind it. A matte black pouch on a dark sheet is a
                hole; one soft disc of the item's own colour behind it gives
                the silhouette an edge to be read against. */}
            <span
              aria-hidden
              className="pointer-events-none absolute size-56 rounded-full blur-3xl"
              style={{ background: 'var(--tint-gradient)', opacity: 0.3 }}
            />

            {/* A pack is taller than it is wide — roughly the proportion of
                the cards inside it, plus the two crimps. 12.5 by 17 was a
                squat rectangle. */}
            {/* Keyed on the item, so moving to the next pack builds a new
                sealed one rather than animating the old one shut. Without it
                the card inside fades out from fully revealed, which shows you
                the thing you have not opened yet. */}
            {/* The camera. A drift in over the turn, a shove in on the tear,
                and a long pull back out as the card settles — which is why
                the card arrives feeling closer than the pack it came out of.
                Everything is anchored on the crimp, so the zoom goes towards
                the tear rather than towards the middle of a pack that is
                about to leave. */}
            <motion.div
              key={item.id}
              className="relative aspect-[11/17.5] h-[min(17.5rem,46dvh)]"
              style={{
                perspective: 1200,
                transformOrigin: CRIMP,
                willChange: 'transform',
              }}
              animate={{
                scale: turning ? PUSH : stage === 'opening' ? CLOSE : 1,
                y: stage === 'opening' ? CLOSE_Y : 0,
              }}
              transition={{
                duration: stage === 'opening' ? 0.46 : stage === 'out' ? 0.85 : TURN / 1000,
                ease:
                  stage === 'opening' ? [0.22, 0.8, 0.3, 1] : stage === 'out' ? [0.16, 1, 0.3, 1] : [0.4, 0, 0.3, 1],
              }}
            >
              {/* What was inside. Held still while the pack leaves it, and
                  tappable once it is the only thing here.

                  Centred rather than pinned to the gap, because the box it is
                  drawn in changes shape: it is the slot inside the pack while
                  it is in the pack, and the artwork's own proportions once it
                  is out. A square render that spends the whole reveal in a
                  tall rectangle is a square render pretending to be a trading
                  card right up until the moment you can check. */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <motion.div
                  role={stage === 'out' ? 'button' : undefined}
                  tabIndex={stage === 'out' ? 0 : undefined}
                  aria-label={stage === 'out' ? `Close ${item.shortName}` : undefined}
                  onClick={() => stage === 'out' && onOpenChange(false)}
                  className={cn(
                    'pointer-events-auto relative',
                    // The shadow goes on the picture, whatever shape it is: a
                    // box shadow where the artwork reaches the corners, and a
                    // drop shadow where it does not.
                    square
                      ? 'rounded-xl shadow-[0_22px_50px_-20px_rgba(0,0,0,0.9)]'
                      : 'drop-shadow-[0_18px_34px_rgba(0,0,0,0.85)]',
                  )}
                  initial={{ opacity: 0, scale: INSIDE, width: SLOT_W, height: SLOT_H }}
                  animate={
                    torn
                      ? {
                          opacity: 1,
                          scale: stage === 'out' ? 1.06 : INSIDE,
                          y: stage === 'out' ? -8 : 0,
                          width: stage === 'out' ? shape.width : SLOT_W,
                          height: stage === 'out' ? shape.height : SLOT_H,
                        }
                      : { opacity: 0, scale: INSIDE, width: SLOT_W, height: SLOT_H }
                  }
                  // The spring is for the arrival; the fade is not on it. A
                  // spring carrying opacity takes most of a second to reach 1,
                  // which left the card still invisible as the pack slid off
                  // it — a reveal of an empty space.
                  //
                  // No delay on the settle: by then the thing is on screen and
                  // the camera is already pulling back, and a card that waits
                  // half a second to find its own shape has been caught
                  // changing shape rather than arriving in it.
                  transition={
                    stage === 'out'
                      ? // Up to size as the pack goes, not after it: the grow
                        // and the slide are one movement, the card coming out.
                        { type: 'spring', stiffness: 150, damping: 22 }
                      : {
                          default: { type: 'spring', stiffness: 150, damping: 24, delay: 0.42 },
                          opacity: { duration: 0.24, delay: 0.38, ease: [0.4, 0, 0.2, 1] },
                        }
                  }
                >
                  {/* Filled rather than fitted. The box is already the shape of
                    the picture, so contain and cover are the same thing here
                    — and `Thumb` would cap a 112px render at 112px, which is
                    a hero the size of a thumbnail. */}
                  <Image
                    src={item.thumb}
                    alt=""
                    fill
                    sizes="240px"
                    className={cn('object-contain', square && 'rounded-xl')}
                  />
                </motion.div>
              </div>

              {/* Two turns on its own axis, held up to be looked at.
                  Rendered two-sided — a face at zero and a face at a hundred
                  and eighty, each hiding its own back — so the halfway point
                  is the other side of the pack rather than the front of it
                  printed backwards. */}
              <motion.div
                className="absolute inset-0"
                style={{
                  transformStyle: 'preserve-3d',
                  willChange: 'transform',
                }}
                animate={{ rotateY: stage === 'sealed' ? 0 : FLIPS }}
                // Eased in as well as out, over long enough that two turns are
                // two turns rather than a flicker. A spin that starts at full
                // speed reads as a glitch on the first frame, which is the
                // one frame everybody is looking at.
                transition={{ duration: SPIN / 1000, ease: [0.65, 0, 0.35, 1] }}
              >
                {/* The strip off the top. */}
                <FoilStrip torn={torn}>
                  <WrapFace />
                </FoilStrip>

                {/* The pack itself, sliding off downwards. */}
                <motion.button
                  type="button"
                  aria-label={`Open the pack from ${collection?.name ?? 'someone'}`}
                  onClick={tear}
                  drag={stage === 'sealed' ? 'y' : false}
                  dragConstraints={{ top: -26, bottom: 0 }}
                  dragElastic={0.32}
                  onDragEnd={(_, info) => {
                    if (info.offset.y < -14) tear();
                  }}
                  // An empty wrapper is not a thing you can tear, and leaving it
                  // tabbable parks a focus stop on top of the card it just gave up.
                  tabIndex={stage === 'sealed' ? undefined : -1}
                  aria-hidden={stage !== 'sealed'}
                  className={cn(
                    'absolute inset-0 block cursor-grab drop-shadow-[0_18px_30px_rgba(0,0,0,0.85)] active:cursor-grabbing',
                    stage !== 'sealed' && 'pointer-events-none',
                  )}
                  style={{
                    clipPath: TORN,
                    WebkitClipPath: TORN,
                    backfaceVisibility: 'hidden',
                  }}
                  // Keyed on torn, not on sealed. Anything other than sealed
                  // included the turn, so the pack began sliding out of frame
                  // on the first beat and the tear happened to an empty stage —
                  // which is why there was a second of nothing before the card.
                  animate={torn ? { y: 300, opacity: 0 } : { y: 0, opacity: 1 }}
                  transition={{
                    // Gone well before the fall is over. A pack that keeps its
                    // weight all the way down is a pack still arriving
                    // somewhere, and there is nowhere below this for it to go.
                    opacity: { duration: 0.26, delay: torn ? 0.56 : 0, ease: 'linear' },
                    duration: 0.7,
                    // Not while it is still turning, and not while the strip is
                    // still coming off: a pack that slides away mid-rip is a
                    // pack nobody saw the front of, torn or otherwise. Late
                    // enough, too, that the card is already behind it — the
                    // pack has to slide off something.
                    delay: torn ? 0.5 : 0,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                >
                  <WrapFace line="PULL TO OPEN" />
                </motion.button>

                {/* The back of it, which is what you see for half of each turn.
                  Dimmed, because the light in the sheet is in front.

                  Whole until it is torn. The front is drawn as two pieces,
                  the strip and what is left under it, which together are a
                  rectangle; the back was only ever the second of those, so
                  for half of every turn you were looking at the back of a
                  pack that had already been opened. */}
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

              {/* What comes out of the gap. The soft disc stays as the
                  warmth behind it; the rays and the sparks are the event. */}
              <AnimatePresence>
                {torn ? (
                  <motion.span
                    key="spill"
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-10 h-24 rounded-full blur-2xl"
                    style={{ background: 'var(--tint-gradient)' }}
                    initial={{ opacity: 0, scaleY: 0.4 }}
                    animate={{ opacity: [0, 0.8, 0], scaleY: [0.4, 1.2, 0.8] }}
                    transition={{ duration: 1.1, delay: 0.3 }}
                  />
                ) : null}
                {torn ? (
                  // Anchored so the point of the fan sits on the tear line,
                  // which is a tenth of the way down the pack.
                  <Rays key="rays" className="-top-[9rem] -right-10 -left-10 h-[10.6rem]" delay={0.28} />
                ) : null}
                {torn ? (
                  <span
                    key="sparks"
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 top-[1.6rem] block h-0"
                  >
                    <Sparkles seed={item.id} from="below" count={10} delay={0.3} />
                  </span>
                ) : null}
              </AnimatePresence>

              {/* And the ones that stay with the card, once it is the only
                  thing here. */}
              {stage === 'out' ? <Sparkles seed={`${item.id}:out`} from="around" count={6} delay={0.25} /> : null}
            </motion.div>
          </div>

          <AnimatePresence mode="wait">
            {/* Above the stage, so what is leaving passes behind it. */}
            {stage === 'out' ? (
              <motion.div
                key="out"
                className="relative z-10 flex flex-col gap-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              >
                <div className="flex items-center justify-center gap-2.5 text-[0.8rem] text-[var(--tint-muted-foreground)]">
                  {item.rarityLabel ? (
                    <span className="flex items-center gap-1.5">
                      <RarityDot label={item.rarityLabel} className="size-5" />
                      {item.rarityLabel}
                    </span>
                  ) : null}
                  <span className="tabular-nums">{ordinal(item.rank)} rarest</span>
                  <span className="font-semibold text-[var(--tint-foreground)] tabular-nums">
                    {formatUsd(usd(askingPrice(item)))}
                  </span>
                </div>
                {/* Looking at the card is the aside; the next pack is the
                    thing you are here for. With none left there is nothing to
                    be primary about, so the button becomes the way out. */}
                <div className="flex gap-2">
                  <Button variant="secondary" size="xl" className="flex-1" asChild>
                    <Link href={`/collectible/${encodeURIComponent(item.id)}`}>
                      Inspect
                      <ArrowUpRight className="size-4" />
                    </Link>
                  </Button>
                  {onNext ? (
                    <Button
                      variant="brand"
                      size="xl"
                      className="flex-[1.3]"
                      onClick={() => {
                        // Sealed before the swap, so the next one arrives
                        // wrapped rather than flashing the card you just had.
                        setStage('sealed');
                        setAgain(true);
                        onNext();
                      }}
                    >
                      <SparkleIcon className="size-4" />
                      Open another
                    </Button>
                  ) : (
                    <Button variant="brand" size="xl" className="flex-[1.3]" onClick={() => onOpenChange(false)}>
                      Done
                    </Button>
                  )}
                </div>
                <p className="pb-1 text-center text-[0.72rem] text-[var(--tint-muted-foreground)]">
                  Scroll down or tap the card to close
                </p>
              </motion.div>
            ) : stage === 'sealed' && !again ? (
              <motion.div key="sealed" className="relative z-10" exit={{ opacity: 0 }}>
                <Button variant="brand" size="xl" className="w-full" onClick={tear}>
                  <SparkleIcon className="size-4" />
                  Tear it open
                </Button>
              </motion.div>
            ) : (
              <motion.p
                key="opening"
                className="relative z-10 pb-2 text-center text-[0.82rem] text-[var(--tint-muted-foreground)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Opening…
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </BottomSheet>
    </Tint>
  );
}
