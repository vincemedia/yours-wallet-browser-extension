'use client';

import Image from '@/image';
import { motion } from 'motion/react';
import { YoursLogo, YoursMark } from '@/components/brand/logo';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Wrapping one before you send it.
 *
 * A collectible handed over bare is a transfer. The same thing in a foil pack
 * is a present, and the difference is entirely in the wrapping — which is why
 * the only thing this costs is the cent it takes to inscribe the wrapper, and
 * why the whole of it is animation.
 *
 * The two panels meet down the middle, where a real card wrapper is sealed,
 * and the seam closes from the bottom up the way a zip does — a slider runs up
 * the seam and the foil is shut behind it. Panels that slide in from the edges
 * read as two doors closing, which is a cupboard, not a wrapper. Then it turns,
 * and the front is the one the recipient opens.
 */

/** Where the wrap is up to. The send screen walks it forward on timers. */
export type WrapPhase = 'open' | 'closing' | 'sealed' | 'turned';

/** How long the slider takes to run the length of the seam. */
const ZIP = { duration: 0.62, ease: [0.4, 0, 0.2, 1] as const };
const SHUT = 'inset(0% 0% 0% 0%)';
const OPEN = 'inset(100% 0% 0% 0%)';

export function GiftWrap({ item, phase, className }: { item: Collectible; phase: WrapPhase; className?: string }) {
  const closed = phase !== 'open';
  const turned = phase === 'turned';

  return (
    <div className={cn('relative', className)} style={{ perspective: 1100 }}>
      <motion.div
        className="relative size-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{
          rotateY: turned ? 180 : 0,
          // A short squash as the last of the seam closes: the jaws come
          // together and the pack gives, which is the only moment in the whole
          // sequence that anything is being pressed.
          scaleX: closed ? [1, 1, 0.97, 1] : 1,
          scaleY: closed ? [1, 1, 1.02, 1] : 1,
        }}
        transition={{
          rotateY: { type: 'spring', stiffness: 120, damping: 18, mass: 0.9 },
          scaleX: { duration: 0.9, times: [0, 0.6, 0.76, 1], ease: 'easeOut' },
          scaleY: { duration: 0.9, times: [0, 0.6, 0.76, 1], ease: 'easeOut' },
        }}
      >
        {/* The back: the artwork, and the foil coming up over it. */}
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          {/* The card, which has corners because a card does. It gives up a
              little room as the foil closes over it — a thing being enclosed
              reads as being enclosed. */}
          <motion.span
            className="absolute inset-0 block overflow-hidden rounded-2xl shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)]"
            initial={false}
            animate={{ scale: closed ? 0.965 : 1 }}
            transition={ZIP}
          >
            <Image src={item.thumb} alt="" fill sizes="160px" className="object-cover" />
          </motion.span>

          {/* The foil, shut from the bottom up. Both panels are already where
              they belong; what travels is how much of the seam is closed.
              Cut to the pouch outside and to the zip inside — two clips on one
              element cannot intersect, so the silhouette is the parent and the
              seal is the child. The rounded box this used to sit in was the
              rounding that looked wrong: a pouch does not have corners, it has
              crimps. */}
          <span
            aria-hidden
            // Wider than the card it is closing over. The pouch pinches in at
            // the waist, so a foil cut to the same box as the artwork leaves a
            // sliver of the artwork showing down each side of a thing that is
            // supposed to be hidden by now.
            className="absolute -inset-x-[5%] -inset-y-[1.5%] block drop-shadow-[0_14px_26px_rgba(0,0,0,0.8)]"
            style={{ clipPath: POUCH, WebkitClipPath: POUCH }}
          >
            <motion.span
              className="absolute inset-0 block"
              initial={{ clipPath: OPEN }}
              animate={{ clipPath: closed ? SHUT : OPEN }}
              transition={ZIP}
            >
              <Half side="left" />
              <Half side="right" />
              {/* The crimp down the seam. */}
              <span
                className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2"
                style={{
                  background:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0.26) 0 2px, rgba(255,255,255,0.22) 2px 4px)',
                }}
              />
              {/* A shine along the foil as it seals. Inside the pouch clip,
                  because a light travelling across the whole box is a light
                  travelling across the page — and faint, because foil this
                  matte would not throw much. */}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-1/3"
                initial={{ x: '-140%', opacity: 0 }}
                animate={closed ? { x: '320%', opacity: [0, 0.5, 0] } : { x: '-140%', opacity: 0 }}
                transition={{ duration: 0.8, delay: closed ? 0.62 : 0, ease: 'easeOut' }}
                style={{
                  background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.3), transparent)',
                }}
              />

              {/* The seals, which is what makes the shape read as a pouch
                  rather than a black panel with a notch out of it. */}
              {(['top', 'bottom'] as const).map((edge) => (
                <span
                  key={edge}
                  className={cn('absolute inset-x-0 h-[10.5%]', edge === 'top' ? 'top-0' : 'bottom-0')}
                  style={{
                    background: RIBS,
                    boxShadow: edge === 'top' ? 'inset 0 -1px 0 rgba(0,0,0,0.85)' : 'inset 0 1px 0 rgba(0,0,0,0.85)',
                  }}
                />
              ))}
            </motion.span>
          </span>

          {/* The slider, running up the seam ahead of the seal. */}
          <motion.span
            aria-hidden
            className="absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-[3px]"
            initial={{ top: '100%', opacity: 0 }}
            animate={closed ? { top: '0%', opacity: [0, 1, 1, 0] } : { top: '100%', opacity: 0 }}
            transition={ZIP}
            style={{
              background: 'linear-gradient(180deg, #d8dde2, #6d7379)',
              boxShadow: '0 0 10px rgba(255,255,255,0.45), inset 0 1px 0 rgba(255,255,255,0.8)',
            }}
          />
        </div>

        {/* The front: the face the recipient tears open. No rounding and no
            clip — the pouch cuts its own pinked silhouette, and a rounded
            parent takes the corners of the seals off. */}
        <div
          className="absolute inset-0 drop-shadow-[0_14px_26px_rgba(0,0,0,0.85)]"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <WrapFace />
        </div>
      </motion.div>
    </div>
  );
}

/** One side of the seam. It does not move; the zip decides how much shows. */
function Half({ side }: { side: 'left' | 'right' }) {
  const left = side === 'left';
  return (
    <span
      aria-hidden
      className={cn('absolute inset-y-0 w-[52%]', left ? 'left-0' : 'right-0')}
      style={{
        background: 'linear-gradient(160deg, #26282b 0%, #101113 45%, #0a0b0c 100%)',
        boxShadow: left ? 'inset -14px 0 22px -14px rgba(0,0,0,0.75)' : 'inset 14px 0 22px -14px rgba(0,0,0,0.75)',
      }}
    >
      {/* Foil, which is mostly the fact that it is not flat. */}
      <span
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(120% 90% at 20% 8%, rgba(255,255,255,0.16), transparent 62%)',
        }}
      />
    </span>
  );
}

/**
 * The branded face.
 *
 * A booster pack, not a gift box: matte black, crimped top and bottom, the
 * mark alone in the middle and one line of small caps under it. Black because
 * the artwork is the only thing in this app allowed to be loud and a wrapper's
 * whole job is to hide artwork — a bright green sleeve would be the loudest
 * thing on the screen while showing nothing at all.
 *
 * The crimp is pressed, so its ribs run across the seal rather than along it,
 * and the body carries one soft sheen off the top-left, which is what stops
 * a black rectangle from reading as a hole.
 */
/**
 * The silhouette of a foil pouch, cut once at module scope.
 *
 * Two things make a pack read as a pack rather than a black rectangle: the
 * pinked edges where the sealing jaws bit, and the fact that the seals are the
 * widest part — the belly is a shade narrower, because there is air in it.
 */
const TEETH = 22;

const POUCH = (() => {
  const pts: string[] = [];
  const at = (x: number, y: number) => pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  for (let i = 0; i <= TEETH; i += 1) at((i / TEETH) * 100, i % 2 ? 0 : 1.6);
  at(100, 11);
  at(98.6, 20);
  at(98.1, 50);
  at(98.6, 80);
  at(100, 89);
  for (let i = TEETH; i >= 0; i -= 1) at((i / TEETH) * 100, i % 2 ? 100 : 98.4);
  at(0, 89);
  at(1.4, 80);
  at(1.9, 50);
  at(1.4, 20);
  at(0, 11);
  return `polygon(${pts.join(', ')})`;
})();

const RIBS = 'repeating-linear-gradient(to bottom, rgba(255,255,255,0.17) 0 0.5px, rgba(0,0,0,0.62) 0.5px 2.4px)';

export function WrapFace({
  className,
  /** The small print along the bottom. */
  line = 'SEALED · 1 COLLECTIBLE',
}: {
  className?: string;
  line?: string;
}) {
  return (
    <span
      className={cn(
        // A container, so the small print can know it has no room. A pack is
        // drawn at 44px in a feed and at 200px in a sheet, and one line of
        // tracked-out caps that fits the second lands on the wordmark in the
        // first.
        '@container relative flex size-full flex-col items-center justify-center',
        className,
      )}
      style={{
        clipPath: POUCH,
        WebkitClipPath: POUCH,
        background: 'linear-gradient(161deg, #2b2e31 0%, #121316 34%, #08090a 100%)',
      }}
    >
      {/* The sheen. One source, off the top-left, barely there. */}
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 78% at 20% 4%, rgba(255,255,255,0.12), rgba(255,255,255,0.028) 36%, transparent 66%)',
        }}
      />
      {/* The fold down the middle, and the two edges turning away from the
          light — this is what stops the face reading as flat paint. */}
      <span
        aria-hidden
        className="absolute inset-0 opacity-70"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(255,255,255,0.05) 7%, transparent 18%, rgba(255,255,255,0.055) 36%, transparent 56%, rgba(0,0,0,0.3) 82%, rgba(255,255,255,0.04) 94%, rgba(0,0,0,0.66) 100%)',
        }}
      />

      {/* The crimped seals. Ribs across the seal, because that is the way the
          jaws that pressed them run. */}
      {(['top', 'bottom'] as const).map((edge) => (
        <span
          key={edge}
          aria-hidden
          className={cn('absolute inset-x-0 h-[10.5%]', edge === 'top' ? 'top-0' : 'bottom-0')}
          style={{
            background: RIBS,
            boxShadow:
              edge === 'top'
                ? 'inset 0 -1px 0 rgba(0,0,0,0.85), inset 0 -2px 0 rgba(255,255,255,0.07)'
                : 'inset 0 1px 0 rgba(0,0,0,0.85), inset 0 2px 0 rgba(255,255,255,0.07)',
          }}
        />
      ))}

      <YoursMark className="relative h-[24%] w-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]" />
      <YoursLogo className="relative mt-[6%] h-[6.5%] w-auto text-white/90" />
      {line ? (
        <span
          className="absolute inset-x-0 bottom-[17%] hidden text-center text-[0.44rem] font-bold tracking-[0.18em] text-nowrap text-white/55 @min-[8rem]:block"
          style={{ fontVariant: 'small-caps' }}
        >
          {line}
        </span>
      ) : null}
    </span>
  );
}
