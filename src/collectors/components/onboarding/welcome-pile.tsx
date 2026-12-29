'use client';

import { useEffect, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { traders } from '@/lib/data/market';
import { personaFor } from '@/lib/data/personas';

/**
 * The people already in here.
 *
 * The last thing before the button is deliberately not another feature. A
 * collecting app with nobody in it is a spreadsheet; what makes this one worth
 * opening twice is that the cards you are missing are in somebody else's deck
 * and they want something out of yours.
 *
 * So the row keeps moving: a new face arrives at the left, everybody shifts
 * along, and the one on the end goes. A row that assembles once and then holds
 * still is a row of six people; a row that keeps turning over is a room, which
 * is the thing the number beside it is counting. The count itself does not
 * move with them, because it is not one of them.
 *
 * Real collectors, wearing what they actually wear: the same personas the
 * Community tab and every provenance row draw from, not stock faces.
 *
 * All eighteen faces are fetched up front, not the six on screen. A face is
 * mounted at the moment it springs in from the left, and an image that starts
 * downloading then is a blank circle sliding into the row — which is the one
 * frame this whole flourish exists to avoid. They are 36px each.
 */

/** How many are on screen, and how often the one on the end is replaced. */
const SHOWN = 6;
const EVERY = 2100;

/**
 * A face, and how far each one laps the one before it.
 *
 * The row is held at exactly the width six of them take. `popLayout` drops
 * the one leaving out of the layout the instant it starts to go, so without
 * a fixed width the row breathes in and out by one avatar every couple of
 * seconds — and the count beside it, which is not one of them, shuffled
 * along with them.
 */
const FACE = 36;
const LAP = 10;
const ROW = SHOWN * (FACE - LAP) + LAP;

/** When the first face lands, and the gap between them. */
const BASE = 0.12;
const STEP = 0.09;

export function WelcomePile({ total = 2_180 }: { total?: number }) {
  const ring = traders;
  const after = BASE + SHOWN * STEP;

  // Counts up rather than along: incrementing this puts a new face at the
  // head of the window and pushes the last one out of the far end.
  const [at, setAt] = useState(0);
  useEffect(() => {
    // Not before the row has finished arriving. A face sliding in while the
    // others are still appearing reads as a glitch rather than as an arrival.
    let ticker = 0;
    const arm = window.setTimeout(
      () => {
        ticker = window.setInterval(() => setAt((n) => n + 1), EVERY);
      },
      after * 1000 + 900,
    );
    return () => {
      window.clearTimeout(arm);
      window.clearInterval(ticker);
    };
  }, [after]);

  const faces = Array.from({ length: SHOWN }, (_, i) => ring[(((at - i) % ring.length) + ring.length) % ring.length]);

  return (
    <div className="flex flex-col items-center gap-2.5">
      {/* Everybody the row will ever show, fetched once and never drawn. */}
      <span aria-hidden className="pointer-events-none absolute size-px overflow-hidden opacity-0">
        {ring.map((trader) => {
          const who = personaFor(trader.handle);
          return who ? <AccountAvatar key={trader.handle} account={who} size={36} loading="eager" /> : null;
        })}
      </span>

      <div className="flex items-center">
        {/* popLayout, so the one leaving stops taking up room the moment it
            starts to go and the rest close the gap in one movement. */}
        <div className="flex shrink-0 -space-x-2.5" style={{ width: ROW }}>
          <AnimatePresence initial={false} mode="popLayout">
            {faces.map((trader, i) => {
              const who = personaFor(trader.handle);
              return (
                <motion.span
                  key={trader.handle}
                  layout
                  // In from the left, so the row assembles and then renews in
                  // the direction it is read.
                  initial={{ opacity: 0, scale: 0.4, x: -14 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.4 }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 26,
                    // Only the first arrival is staggered; after that each
                    // face is on its own and should not wait for five others.
                    delay: at === 0 ? BASE + i * STEP : 0,
                  }}
                  style={{ zIndex: SHOWN - i }}
                >
                  {who ? (
                    <AccountAvatar account={who} size={FACE} className="ring-2 ring-background" />
                  ) : (
                    <Avatar seed={trader.handle} size={FACE} className="ring-2 ring-background" />
                  )}
                </motion.span>
              );
            })}
          </AnimatePresence>
        </div>

        <motion.span
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20, delay: after }}
          className="relative z-10 -ml-2.5 flex h-9 min-w-9 items-center justify-center rounded-full bg-brand px-2.5 text-[0.72rem] font-bold text-primary-foreground tabular-nums ring-2 ring-background"
        >
          +<CountUp to={total - SHOWN} delay={after + 0.05} />
        </motion.span>
      </div>

      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: after + 0.18 }}
        className="text-[0.78rem] font-medium text-foreground"
      >
        collectors trading here already
      </motion.p>
    </div>
  );
}

/** Rolls once from zero, after a delay. */
function CountUp({ to, delay }: { to: number; delay: number }) {
  const count = useMotionValue(0);
  // Starts at zero on both sides of hydration, so there is nothing to guard
  // against: the server renders "0" and so does the client's first frame.
  const shown = useTransform(count, (n) => Math.round(n).toLocaleString('en-GB'));

  useEffect(() => {
    const controls = animate(count, to, {
      duration: 1.1,
      delay,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [count, to, delay]);

  return <motion.span>{shown}</motion.span>;
}
