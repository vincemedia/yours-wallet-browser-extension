'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from '@/image';
import { useRouter } from '@/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Flame } from 'lucide-react';
import { BurnedToast } from '@/components/collectible/burned-toast';
import { EmberBurn, frontReaches } from '@/components/collectible/ember-burn';
import { DRAGON_BOX, DRAGON_PATH } from '@/lib/brand/dragon-path';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/stores/app-store';
import { rng } from '@/lib/rng';
import { play, preload } from '@/lib/sound';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';
import type { Collectible } from '@/lib/types';

/**
 * Burning one.
 *
 * The only action in the app that destroys something, so it is the only one
 * that asks twice and the only one that takes its time. A dialog with a red
 * button would be enough to prevent the mistake; it would not be enough to
 * make anyone feel the weight of it, and feeling the weight is the point of
 * the gesture on a chain where this is permanent.
 *
 * So: a flip-top lighter, held at an angle under the corner of the card. It
 * opens with its own sound the moment the question is asked, and you watch the
 * flame while you decide. Then the card catches, chars from the bottom up, and
 * comes apart into ash on the way.
 */

/** How long the fire takes to cross the card. */
const BURN = 2.2;
/**
 * Where the flame meets the card, in the card's own box with nothing at the
 * bottom-left. The lighter is held under the right-hand corner, so that is
 * where the paper catches; everything after is the fire finding its own way.
 */
const IGNITION: [number, number] = [0.84, 0.06];
/** When the item actually leaves the deck: the fire has reached the top. */
const DONE_MS = 2600;
/** How long after the question before the cap flips. */
const STRIKE_MS = 240;
/** How far the lighter leans. */
const TILT = -20;
/**
 * What the flame has to do to stand up in it.
 *
 * The opposite of the lean, not the lean — rotating the flame by the same
 * amount as the case tips it twice as far over, which is the wrong direction
 * for the one thing in this drawing that answers to gravity.
 */
const UPRIGHT = -TILT;

export function BurnSheet({
  item,
  open,
  onOpenChange,
  onBurned,
}: {
  item: Collectible;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whatever was showing the item has to stop showing it. */
  onBurned?: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const burn = useApp((s) => s.burn);
  const [burning, setBurning] = useState(false);
  const [lit, setLit] = useState(false);
  /** Stops the fire when the fire stops, rather than when the file ends. */
  const hush = useRef<(() => void) | null>(null);

  /**
   * The cap flips a quarter of a second after the question is asked.
   *
   * Not on the same frame: a lighter that is already open when the sheet
   * arrives is a picture of a lighter, and the small delay is what makes it an
   * action somebody took. The sound rides the same beat.
   */
  useEffect(() => {
    if (!open) return;
    preload('lighter', 'burning');
    const timer = window.setTimeout(() => {
      setLit(true);
      play('lighter', { volume: 0.55 });
    }, STRIKE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Nothing should still be burning once the sheet has gone.
  useEffect(() => () => hush.current?.(), []);

  /** Shut, and put the lighter away: the next time has to start closed. */
  function close() {
    hush.current?.();
    hush.current = null;
    setLit(false);
    setBurning(false);
    onOpenChange(false);
  }

  function light() {
    setBurning(true);
    hush.current = play('burning', { volume: 0.5, loop: true });
    // Long enough to watch it go. The item leaves the deck when the fire
    // reaches the top, not when the button is pressed.
    window.setTimeout(() => {
      burn(account.id, item.id);
      toast.custom(() => <BurnedToast item={item} />, { duration: 5200 });
      close();
      onBurned?.();
      router.push(`/collection/${item.collection}`);
    }, DONE_MS);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        if (burning) return;
        if (!next) close();
      }}
      title={burning ? 'Burning' : 'Burn this?'}
      description={burning ? undefined : 'It leaves your deck for good. There is no undoing it.'}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative h-[19rem] w-full">
          <Pyre item={item} burning={burning} lit={lit} />
        </div>

        {!burning ? (
          <div className="flex w-full gap-2">
            <Button variant="secondary" size="xl" className="flex-1" onClick={close}>
              Keep it
            </Button>
            <Button size="xl" className="flex-1 bg-destructive text-white hover:brightness-110" onClick={light}>
              <Flame className="size-4" />
              Burn it
            </Button>
          </div>
        ) : (
          <p className="pb-1 text-center text-[0.82rem] text-muted-foreground">Writing the spend to the chain…</p>
        )}
      </div>
    </BottomSheet>
  );
}

/** A flake of the card, on its way up. */
interface Ash {
  i: number;
  /** Where it was on the card, left and up from the bottom, 0–1. */
  x: number;
  y: number;
  size: number;
  rise: number;
  drift: number;
  spin: number;
  life: number;
  ember: boolean;
  /** When the fire gets here, as a fraction of the burn. */
  reach: number;
}

/**
 * The card, the lighter under it, and what happens when the two meet.
 *
 * The fire is one number: `--burn`, a registered percentage climbing the card.
 * The mask is cut at it, the char is painted just above it and the ember line
 * sits on it, so the three can never disagree about where the fire is. Every
 * card in the app burns this way without anybody drawing a burnt version of it.
 *
 * The flakes are the card coming apart rather than smoke leaving it: each one
 * is placed somewhere on the artwork and lights at the moment the line reaches
 * its own height, which is what makes it read as disintegration and not as a
 * particle effect played over the top.
 */
function Pyre({
  item,
  burning,
  lit,
}: {
  item: Collectible;
  burning: boolean;
  /** The cap is open and the wick has caught. */
  lit: boolean;
}) {
  /** The canvas has the artwork, so the placeholder under it can go. */
  const [drawn, setDrawn] = useState(false);

  // Laid out once and never redrawn, so the fire is the same fire from the
  // first frame to the last.
  const ash = useMemo<Ash[]>(() => {
    const r = rng(`burn:${item.id}`);
    return Array.from({ length: 72 }, (_, i) => ({
      i,
      x: r.next(),
      y: r.next(),
      size: r.range(2, 5.5),
      rise: r.range(60, 190),
      drift: r.range(-34, 46),
      spin: r.range(-220, 220),
      life: r.range(0.85, 1.6),
      ember: r.chance(0.42),
      reach: 0,
    })).map((a) => ({ ...a, reach: frontReaches(a.x, a.y, IGNITION) }));
  }, [item.id]);

  return (
    <>
      {/* Under the card: the heat, which is what makes the flame look like it
          is doing something rather than sitting there. */}
      <AnimatePresence>
        {burning ? (
          <motion.span
            key="heat"
            aria-hidden
            className="pointer-events-none absolute bottom-16 left-1/2 h-48 w-60 -translate-x-1/2 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(60% 60% at 50% 100%, rgba(255,170,40,0.95), rgba(255,70,12,0.38) 55%, transparent 76%)',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.6, times: [0, 0.12, 0.7, 1] }}
          />
        ) : null}
      </AnimatePresence>

      {/* The card, leaning away from the flame under its right-hand corner. */}
      <motion.div
        className="absolute top-3 left-1/2 w-36"
        style={{ x: '-50%' }}
        animate={
          burning
            ? {
                x: '-50%',
                rotate: [-7, -9.5, -4.5, -8, -6],
                y: [0, -3, 2, -7, -22],
              }
            : { x: '-50%', rotate: -7, y: 0 }
        }
        transition={
          burning
            ? { duration: 2.6, times: [0, 0.22, 0.46, 0.74, 1], ease: 'easeIn' }
            : { type: 'spring', stiffness: 180, damping: 18 }
        }
      >
        {/* The artwork, and the fire eating it.

            Both are the same canvas: the shader draws the card and takes it
            away, because the char, the ember and the hole have to agree about
            where the edge is to the pixel, and three elements stacked on a
            mask never quite will. */}
        <div className="relative overflow-hidden rounded-xl">
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-xl"
            style={{ boxShadow: '0 18px 40px -18px rgba(0,0,0,0.9)' }}
            animate={{ opacity: burning ? 0 : 1 }}
            transition={{ duration: 0.5 }}
          />
          {/* Holds the box open at the artwork's own shape and carries the
              picture until the canvas has one of its own — then gets out of
              the way. The canvas is drawing the same thing, and anything left
              underneath it shows through the holes. */}
          <Image
            src={item.thumb}
            alt=""
            width={item.width}
            height={item.height}
            className={cn('h-auto w-full', drawn && 'invisible')}
          />
          <span className="absolute inset-0">
            <EmberBurn
              src={item.thumb}
              origin={IGNITION}
              burning={burning}
              duration={BURN}
              seed={item.id}
              onReady={() => setDrawn(true)}
            />
          </span>
        </div>

        {/* The flakes. Outside the masked box, because they leave it. */}
        <span aria-hidden className="pointer-events-none absolute inset-0">
          {ash.map((a) => (
            <motion.span
              key={a.i}
              className="absolute block rounded-[1px]"
              style={{
                left: `${a.x * 100}%`,
                bottom: `${a.y * 100}%`,
                width: a.size,
                height: a.size * (a.ember ? 1 : 1.3),
                background: a.ember ? '#ff8a18' : '#6d6a66',
                boxShadow: a.ember ? '0 0 6px rgba(255,138,24,0.8)' : undefined,
              }}
              initial={{ opacity: 0, y: 0, x: 0, scale: 1, rotate: 0 }}
              animate={
                burning
                  ? {
                      opacity: [0, 1, 1, 0],
                      y: -a.rise,
                      x: a.drift,
                      scale: [1, 0.9, 0.3],
                      rotate: a.spin,
                    }
                  : { opacity: 0 }
              }
              transition={
                burning
                  ? {
                      duration: a.life,
                      // Lights when the front reaches it, which is what
                      // makes this the card coming apart rather than smoke
                      // drawn over the top of it. Distance from the ignition
                      // point, stretched the way the fire is.
                      delay: a.reach * BURN,
                      ease: 'easeOut',
                      times: [0, 0.12, 0.6, 1],
                    }
                  : { duration: 0.2 }
              }
            />
          ))}
        </span>
      </motion.div>

      {/* The lighter, held at an angle under the card's lower corner. It is
          shut when the question arrives and flips open a beat later, because a
          lighter nobody has struck is not a threat and a lighter that was
          already open is a picture of one. */}
      <motion.div
        className="absolute right-[1%] bottom-0 origin-bottom"
        animate={burning ? { y: 30, rotate: TILT - 16, opacity: 0 } : { y: 0, rotate: TILT, opacity: 1 }}
        transition={{ duration: 0.65, delay: burning ? 0.9 : 0, ease: 'easeIn' }}
      >
        <Lighter lit={lit} />
      </motion.div>
    </>
  );
}

/**
 * The two halves of one rounded rectangle, cut across.
 *
 * Drawn as paths rather than two rounded rects because the corners at the cut
 * have to be square: a lid and a body that each round all four of their own
 * corners pinch in at the seam, and the thing stops looking like one object
 * that opens and starts looking like two that happen to be stacked.
 */
const LID = 'M26 18A8 8 0 0 1 34 10L86 10A8 8 0 0 1 94 18L94 58L26 58Z';
const LID_CAVITY = 'M30.5 19A4.5 4.5 0 0 1 35 14.5L85 14.5A4.5 4.5 0 0 1 89.5 19L89.5 58L30.5 58Z';
const CASE = 'M26 56L94 56L94 152A8 8 0 0 1 86 160L34 160A8 8 0 0 1 26 152Z';

/**
 * Where the dragon sits on the case, and how far off it the pass is drawn.
 *
 * Measured off the artwork's ink rather than its viewBox: the icon is a round
 * badge and the dragon only occupies the middle of it, so centring the square
 * would centre a lot of fresh air.
 */
const ENGRAVING = { cx: 60, cy: 106, width: 54 };

function engrave(dx: number, dy: number): string {
  const scale = ENGRAVING.width / DRAGON_BOX.width;
  return [
    `translate(${ENGRAVING.cx + dx} ${ENGRAVING.cy + dy})`,
    `scale(${scale.toFixed(4)})`,
    `translate(${-DRAGON_BOX.cx} ${-DRAGON_BOX.cy})`,
  ].join(' ');
}

/**
 * A chrome flip-top lighter.
 *
 * The windproof kind, because the gesture wants weight behind it: a hinged
 * case that takes a thumb to open, a chimney round the wick, a flint wheel.
 * Drawn rather than photographed, like everything else in the app that is not
 * a collectible.
 *
 * What makes a drawing of chrome read as chrome is never the colour — it is
 * that the gradient turns over more than once. A metal face catches the sky at
 * the top, the ground at the bottom and the room in between, so the ramp goes
 * light, dark, light, dark rather than light to dark; everything else here is
 * one highlight and two shadows laid on top of that.
 *
 * The hinge is at the back, which in this view is the right-hand edge, and the
 * lid falls away backwards over it — the way a lid that is held open by a
 * hinge actually sits, rather than standing up like a door.
 */
function Lighter({ lit }: { lit: boolean }) {
  return (
    <span className="relative block">
      {/* The light it throws, which is most of what sells it. */}
      <motion.span
        aria-hidden
        className="absolute top-0 left-[28%] block size-24 -translate-x-1/2 -translate-y-1/3 rounded-full blur-2xl"
        style={{ background: 'rgba(255,150,30,0.5)' }}
        animate={lit ? { opacity: [0.5, 1, 0.68, 0.95, 0.5] } : { opacity: 0 }}
        transition={lit ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
      />

      <svg width="132" height="162" viewBox="-10 -50 200 230" fill="none" aria-hidden>
        <defs>
          {/* Chrome: the ramp turns over three times, which is the whole of it. */}
          <linearGradient id="zip-case" x1="26" y1="0" x2="94" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6f7a81" />
            <stop offset="0.07" stopColor="#e9eef1" />
            <stop offset="0.24" stopColor="#9ba5ac" />
            <stop offset="0.42" stopColor="#fbfdfe" />
            <stop offset="0.58" stopColor="#aeb8bf" />
            <stop offset="0.78" stopColor="#5d666c" />
            <stop offset="0.93" stopColor="#c3ccd2" />
            <stop offset="1" stopColor="#3f4750" />
          </linearGradient>
          <linearGradient id="zip-band" x1="0" y1="56" x2="0" y2="160" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="0.3" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.62" stopColor="#000000" stopOpacity="0.28" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id="zip-inside" x1="26" y1="10" x2="94" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#aab3ba" />
            <stop offset="0.4" stopColor="#737c83" />
            <stop offset="1" stopColor="#4a5257" />
          </linearGradient>
          <linearGradient id="zip-insert" x1="36" y1="20" x2="86" y2="60" gradientUnits="userSpaceOnUse">
            <stop stopColor="#b9c2c8" />
            <stop offset="0.5" stopColor="#6c757c" />
            <stop offset="1" stopColor="#3b4247" />
          </linearGradient>
          {/* The face, so nothing engraved on it can run off the edge. */}
          <clipPath id="zip-face">
            <path d={CASE} />
          </clipPath>
          <path id="zip-dragon" d={DRAGON_PATH} fillRule="evenodd" />
          <radialGradient id="zip-flame" cx="0.5" cy="0.86" r="0.72">
            <stop stopColor="#fffdf0" />
            <stop offset="0.24" stopColor="#ffd86b" />
            <stop offset="0.56" stopColor="#ff9b1f" />
            <stop offset="1" stopColor="#ff4d0a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* It is standing on something. */}
        <ellipse cx="60" cy="163" rx="40" ry="6" fill="rgba(0,0,0,0.45)" />

        {/* The insert: chimney, wheel and wick, sunk into the case. */}
        <g>
          <rect x="34" y="30" width="52" height="30" rx="2" fill="url(#zip-insert)" />
          {/* the chimney, perforated in two rows the way the real one is */}
          <rect x="38" y="24" width="30" height="34" rx="3" fill="#7c858c" />
          <rect x="38" y="24" width="30" height="34" rx="3" fill="url(#zip-band)" />
          {[43, 50, 57, 63].map((x) =>
            [32, 40].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill="rgba(0,0,0,0.5)" />),
          )}
          {/* the wick, charred */}
          <rect x="50" y="17" width="7" height="9" rx="2.5" fill="#4a403a" />
          <rect x="50" y="17" width="7" height="3.4" rx="1.7" fill="#241d1a" />
          {/* the flint wheel, half behind the chimney */}
          <circle cx="78" cy="34" r="10.5" fill="#5f686e" />
          <circle cx="78" cy="34" r="10.5" fill="url(#zip-band)" />
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <rect
                key={i}
                x={78 - 0.9}
                y={34 - 10.2}
                width="1.8"
                height="4.4"
                rx="0.9"
                fill="rgba(255,255,255,0.55)"
                transform={`rotate(${(a * 180) / Math.PI} 78 34)`}
              />
            );
          })}
          <circle cx="78" cy="34" r="3.2" fill="#39403f" />
        </g>

        {/* The flame.

            Two things a drawn flame gets wrong. It is symmetrical, and a real
            one is a lick — fat at the base, leaning, and curling back on itself
            at the tip. And it is drawn square to the lighter, when the one
            thing a flame does not care about is which way you are holding it:
            hot gas goes up, so the flame is counter-rotated out of the tilt the
            whole lighter is sitting at and stands vertical regardless.

            It hinges on the bottom of its own box rather than a point in the
            drawing, because motion puts SVG transforms in `fill-box` and a
            coordinate from the artwork would resolve somewhere else entirely. */}
        <AnimatePresence>
          {lit ? (
            <motion.g
              key="flame"
              style={{ originX: 0.5, originY: 1 }}
              initial={{ scaleY: 0.1, scaleX: 0.5, opacity: 0, rotate: UPRIGHT }}
              animate={{
                scaleY: [1, 1.22, 0.9, 1.14, 1],
                scaleX: [1, 0.9, 1.08, 0.94, 1],
                rotate: [UPRIGHT, UPRIGHT - 3, UPRIGHT + 3.5, UPRIGHT - 1.5, UPRIGHT],
                opacity: 1,
              }}
              exit={{ scaleY: 0.1, opacity: 0 }}
              transition={{
                scaleY: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
                scaleX: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' },
                opacity: { duration: 0.18 },
              }}
            >
              <path
                d="M53 20C42 12 43-4 48-14C51-20 54-28 52-41C58-31 61-20 62-10C63 2 61 13 53 20Z"
                fill="url(#zip-flame)"
              />
              <path d="M53 17C47 11 48 0 51-8C53-13 55-18 53-27C57-18 58-10 58-4C58 5 57 13 53 17Z" fill="#ffe08a" />
              <ellipse cx="53" cy="14" rx="4.4" ry="7" fill="#5aa8ff" opacity="0.55" />
            </motion.g>
          ) : null}
        </AnimatePresence>

        {/* The lid, hinged at the back — which in this view is the right edge —
            and falling away over the hinge rather than standing up.

            Squashed as it goes, which is the only honest way to draw it flat:
            an open lid is turned away from you, and a rectangle that keeps its
            full width through a hundred and fifteen degrees reads as a flap
            lying on the table rather than a lid leaning back. Drawn before the
            case so the case's edge covers where it passes behind. */}
        <motion.g
          // Its own bottom-right corner, which is the hinge. A coordinate from
          // the drawing would be wrong: motion transforms SVG in `fill-box`, so
          // `93px 57px` is measured from this group's bounding box rather than
          // from the viewBox — which is how the lid came to swing off a point
          // outside itself and float away from the case.
          style={{ originX: 1, originY: 1 }}
          animate={{ rotate: lit ? 112 : 0, scaleX: lit ? 0.58 : 1 }}
          transition={{ type: 'spring', stiffness: 230, damping: 16, mass: 0.75 }}
        >
          <path d={LID} fill="url(#zip-case)" />
          <path d={LID} fill="url(#zip-band)" />
          <path d={LID} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
          {/* Past ninety degrees you are looking at the inside of the lid,
              which is matte and in its own shadow. Without this an open lid
              reads as a second bright panel lying across the case. */}
          <motion.g animate={{ opacity: lit ? 1 : 0 }} transition={{ duration: 0.2, delay: lit ? 0.16 : 0 }}>
            {/* Still the same chrome, just facing away from the light. */}
            <path d={LID} fill="url(#zip-case)" />
            <path d={LID} fill="rgba(0,0,0,0.44)" />
            {/* the cavity, and the lip around it that says this is a folded
                sheet of metal with a hollow in it rather than a flat plate */}
            <path d={LID_CAVITY} fill="url(#zip-inside)" />
            <path d={LID_CAVITY} fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="0.9" />
            <path d={LID} fill="none" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
            {/* the folded edge on the hinge side, catching the light */}
            <rect x="87.5" y="12" width="6" height="45" rx="3" fill="#dde3e8" />
          </motion.g>
        </motion.g>

        {/* The case. */}
        <path d={CASE} fill="url(#zip-case)" />
        <path d={CASE} fill="url(#zip-band)" />
        <path d={CASE} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
        {/* the seam the lid closes onto, and the stamped base */}
        <rect x="26" y="56" width="68" height="1.6" fill="rgba(0,0,0,0.3)" />
        <rect x="31" y="150" width="58" height="1.4" rx="0.7" fill="rgba(0,0,0,0.22)" />

        {/* The dragon, cut into the face.

            Three passes of one path, which is all an engraving is: the cut
            itself in shadow, a lip a hair above and left of it catching the
            light the way a burr does, and the floor of the cut holding a little
            of the metal it was cut out of. Drawn over the brushed finish rather
            than under it, because a mark you can only see at one angle is a
            mark nobody will notice at this size. */}
        <g clipPath="url(#zip-face)">
          <use href="#zip-dragon" transform={engrave(0.55, 0.55)} fill="#000" opacity="0.42" />
          <use href="#zip-dragon" transform={engrave(-0.5, -0.5)} fill="#fff" opacity="0.34" />
          <use href="#zip-dragon" transform={engrave(0, 0)} fill="#2a3036" opacity="0.3" />
        </g>

        {/* The hinge, at the back: five knuckles on one pin, drawn last so the
            lid turns behind them and stays attached to the case while it does. */}
        {[42, 50, 58, 66, 74].map((y, i) => (
          <rect
            key={y}
            x="88.5"
            y={y}
            width="10"
            height="7"
            rx="3.5"
            fill={i % 2 ? '#6f787e' : '#aeb7bd'}
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.8"
          />
        ))}
        <rect x="92.6" y="41" width="1.8" height="41" rx="0.9" fill="rgba(0,0,0,0.45)" />
      </svg>
    </span>
  );
}
