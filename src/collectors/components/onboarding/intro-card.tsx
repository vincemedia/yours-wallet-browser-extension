'use client';

import { motion } from 'motion/react';
import { IntroArt, type IntroArtKind } from '@/components/onboarding/intro-art';
import type { Collection } from '@/lib/types';

/**
 * One card of the intro.
 *
 * A colour, a working sketch of the thing being described, and the one line it
 * has to make. The colour is the card's own rather than the set's: five sets
 * extracted from five lots of artwork gave five variations on brown, and a
 * stack of cards you slide through wants to be unmistakably five cards. The
 * set still shows up, in the sketch, as the actual thumbnails from its actual
 * items.
 *
 * Artwork used to fill the whole card and the copy sat on a scrim over it.
 * That read as a poster for a collection rather than an explanation of a
 * wallet, and no amount of scrim makes white type reliable over somebody
 * else's picture.
 */

/** The five grounds, as one spread round the wheel from the brand green. */
export const TONES = {
  emerald: { from: '#063524', to: '#02140e', glow: 'rgba(52,211,153,0.42)' },
  azure: { from: '#0a2b55', to: '#030f20', glow: 'rgba(96,165,250,0.38)' },
  violet: { from: '#2d1162', to: '#100523', glow: 'rgba(167,139,250,0.40)' },
  amber: { from: '#512a07', to: '#1a0d02', glow: 'rgba(251,191,36,0.34)' },
  plum: { from: '#4a1040', to: '#190516', glow: 'rgba(244,114,182,0.36)' },
} as const;

export type IntroTone = keyof typeof TONES;

export function IntroCard({
  collection,
  title,
  body,
  tone,
  art,
  step,
  steps,
  eyebrow,
  active = false,
}: {
  collection: Collection;
  title: string;
  body: string;
  tone: IntroTone;
  art: IntroArtKind;
  /** One-based, for the counter in the corner. */
  step: number;
  steps: number;
  /** Two or three words on what this card is about. */
  eyebrow: string;
  /** Whether this is the card the scroll has arrived at. */
  active?: boolean;
}) {
  const { from, to, glow } = TONES[tone];

  return (
    <article
      className="relative flex h-full w-full flex-col overflow-hidden rounded-[1.9rem] ring-1 ring-white/10 ring-inset shadow-[0_32px_80px_-32px_rgba(0,0,0,0.85)]"
      style={{
        // Two blooms, not one. A single light in the corner reads as a
        // gradient; a second one low on the other side gives the card a
        // front and a back, which is what makes five flat colours look lit.
        background: [
          `radial-gradient(130% 92% at 14% -4%, ${glow} 0%, rgba(0,0,0,0) 58%)`,
          `radial-gradient(90% 60% at 96% 104%, ${glow} 0%, rgba(0,0,0,0) 62%)`,
          `linear-gradient(162deg, ${from} 0%, ${to} 100%)`,
        ].join(', '),
      }}
    >
      {/* Graph paper, barely. It gives the wireframe something to be drawn on
          and keeps a large flat gradient from looking like a loading state. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.085) 1px, transparent 1px)',
          backgroundSize: '13px 13px',
        }}
      />
      {/* A light crossing the colour, slowly. Starts off the card, so under
          reduced motion there is simply no sheen. Faint on purpose: this is
          the ground behind a sketch and a line of type, and a highlight you
          can watch travel is a highlight competing with both. */}
      <span
        aria-hidden
        className="wf-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.045) 50%, rgba(255,255,255,0) 100%)',
        }}
      />
      {/* The foot darkens, so the copy is on a known quantity whatever the
          colour above it is doing. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(to top, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.12) 38%, rgba(0,0,0,0) 62%)',
        }}
      />

      {/* The head of the card. The progress rail went when the chevrons
          arrived, and without it a stack of five is five cards with no sense
          of how many are left. Two or three words and a count put that back
          in the space the artwork used to fill. */}
      <div className="relative flex items-center justify-between gap-3 px-6 pt-6">
        <p className="min-w-0 truncate text-[0.66rem] font-semibold tracking-[0.16em] text-white/60 uppercase">
          {eyebrow}
        </p>
        <p className="shrink-0 text-[0.66rem] font-semibold text-white/45 tabular-nums">
          <span className="text-white/85">{String(step).padStart(2, '0')}</span>
          {' / '}
          {String(steps).padStart(2, '0')}
        </p>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pt-3 pb-2">
        <IntroArt kind={art} collection={collection} />
      </div>

      {/* Lifted off the bottom edge. The copy is the last thing on the card
          and it was sitting on the floor of it. */}
      <div className="relative flex flex-col gap-2.5 p-6 pb-11">
        <h2 className="text-display text-[2.05rem] leading-[1.05] text-balance text-white">
          <Words text={title} active={active} step={0.045} />
        </h2>
        {/* Three lines at most, at this measure. A card somebody meets while
            learning to scroll is a card they skim, and the fourth line is the
            one that turns a claim into a paragraph. */}
        <p className="max-w-[34ch] text-[1rem] leading-snug text-pretty text-white/85">
          <Words text={body} active={active} step={0.014} after={0.26} />
        </p>
      </div>
    </article>
  );
}

/**
 * A line arriving a word at a time.
 *
 * Scrolling to a card is the moment its argument is made, and a sentence that
 * is simply already there is a sentence the eye skips on its way back to the
 * picture. Set word by word it is read, which on a card carrying one claim is
 * the whole job.
 *
 * Words rather than letters: letters are a title sequence and this is a
 * paragraph somebody has to understand. The spaces live inside the spans, so
 * the line still wraps and still balances.
 *
 * Keyed on `active`, so coming back up a card plays it again rather than
 * leaving a sentence that was set once and is now just type.
 */
function Words({
  text,
  active,
  step,
  after = 0,
}: {
  text: string;
  active: boolean;
  /** Seconds between one word and the next. */
  step: number;
  /** Seconds before the first one. */
  after?: number;
}) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, i) => (
        <motion.span
          key={`${active ? 'on' : 'off'}-${i}-${word}`}
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, y: '0.3em' }}
          animate={active ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
          transition={{
            duration: 0.42,
            delay: active ? after + i * step : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </motion.span>
      ))}
    </>
  );
}
