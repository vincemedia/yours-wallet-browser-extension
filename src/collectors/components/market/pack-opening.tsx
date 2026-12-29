'use client';

import { useRef, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, Minimize2, Rotate3D, X } from 'lucide-react';
import { InspectionDialog } from '@/components/collectible/inspection-dialog';
import { TurnCard } from '@/components/collectible/turn-card';
import { FoilStrip } from '@/components/collectible/foil-strip';
import { Confetti } from '@/components/confetti';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { openPack } from '@/lib/data/launchpad';
import { haptic } from '@/lib/haptic';
import { STRIP, TORN } from '@/lib/pack-tear';
import { askingPrice, usd } from '@/lib/data/market';
import { formatBsv, formatUsd, ordinal } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

type Stage = 'sealed' | 'tearing' | 'dealing' | 'done';

const SPECTACULAR = new Set(['legendary', 'mythic', 'mythical', 'diamond']);
const EASE = [0.22, 1, 0.36, 1] as const;
const PACK_ART = '/images/gen5-pack.webp';

/** Mounted once per pack. The first card is already inside the wrapper
 * when it opens, and stays mounted all the way through inspection. */
export function PackOpening({ onClose, packId, cards = 10 }: { onClose: () => void; packId: string; cards?: number }) {
  const acquire = useApp((s) => s.acquire);
  const accountId = useApp((s) => s.activeAccountId);
  const markOpened = useApp((s) => s.openPack);
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>('sealed');
  const [index, setIndex] = useState(0);
  const [duration, setDuration] = useState(0.64);
  const [pulled] = useState(() =>
    openPack(packId, cards)
      .map(getCollectible)
      .filter((item): item is Collectible => !!item),
  );
  const current = pulled[index];
  const best = [...pulled].sort((a, b) => a.rank - b.rank)[0];
  const ownedPack = getCollectible(packId);
  const dealing = stage === 'dealing';
  const sealed = stage === 'sealed';
  const last = index === pulled.length - 1;
  const stepped = useRef(0);
  const focused = expanded && stage !== 'done';
  function previous() {
    if (dealing && index > 0) {
      stepped.current = 0;
      setIndex(index - 1);
    }
  }

  function tear(progress: number) {
    if (!sealed) return;
    // The tear commits the pack. Closing during inspection must not lose
    // the remaining cards or allow the same pack to be opened twice.
    acquire(
      accountId,
      pulled.map((p) => p.id),
    );
    markOpened(packId);
    if (reduce) haptic(18);
    setDuration(0.64 * (1 - progress));
    setStage(reduce ? 'dealing' : 'tearing');
  }

  function next() {
    if (!dealing || Date.now() - stepped.current < 350) return;
    stepped.current = Date.now();
    if (last) {
      setStage('done');
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <InspectionDialog
      title="Open a pack"
      immersive={focused}
      onClose={onClose}
      onStep={(delta) => (delta < 0 ? previous() : next())}
    >
      <Tint
        stops={dealing ? current.palette.stops : ownedPack?.palette.stops}
        className={cn(
          'relative isolate mx-auto flex h-full w-full flex-col pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]',
          focused ? 'min-h-[20rem] max-w-5xl px-3' : 'min-h-[28rem] max-w-md px-5',
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(ellipse at 50% 42%, #ffffff18, transparent 65%)' }}
        />
        <div data-controls className="relative z-30 flex shrink-0 items-center gap-2">
          <p aria-live="polite" className="mr-auto text-sm font-semibold text-white/70 tabular-nums">
            {dealing ? `Card ${index + 1} of ${pulled.length}` : ownedPack ? 'Generation 3 pack' : 'Generation 5 pack'}
          </p>
          {stage !== 'done' && (
            <Button
              variant="ghost"
              size="icon-xl"
              aria-label={focused ? 'Show pack controls' : 'Expand pack'}
              onClick={() => setExpanded(!expanded)}
            >
              {focused ? <Minimize2 /> : <Maximize2 />}
            </Button>
          )}
          <Button
            variant="secondary"
            size="icon-xl"
            aria-label="Close"
            className="bg-white/10 text-white"
            onClick={onClose}
          >
            <X className="size-[1.1rem]" />
          </Button>
        </div>
        {stage === 'done' ? (
          <div className="my-auto py-4">
            <Summary pulled={pulled} best={best} onClose={onClose} />
          </div>
        ) : (
          <>
            <div
              className="relative grid min-h-0 flex-1 place-items-center [container-type:size]"
              onWheel={(e) => {
                if (e.deltaY > 10) next();
              }}
            >
              <motion.span
                key={current.id}
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: sealed ? 0 : 0.65 }}
                transition={{ duration: 0.5, delay: stage === 'tearing' ? duration : 0 }}
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse, ${current.palette.stops[0]}88, transparent 70%)`,
                }}
              />
              <div
                className={cn(
                  'relative aspect-[3/4] [perspective:1100px] transition-[width] duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
                  focused ? 'w-[min(97cqw,68cqh)]' : 'w-[min(87cqw,63cqh,20rem)]',
                )}
              >
                <motion.div
                  className="absolute inset-0"
                  initial={false}
                  animate={
                    stage === 'tearing'
                      ? {
                          scale: [0.71, 0.76, 0.76, 1],
                          y: [8, -14, -14, 0],
                          rotateY: [0, -7, -7, 0],
                          opacity: 1,
                        }
                      : {
                          scale: sealed ? 0.71 : 1,
                          y: sealed ? 8 : 0,
                          rotateY: 0,
                          opacity: sealed ? 0 : 1,
                        }
                  }
                  transition={
                    stage === 'tearing'
                      ? {
                          duration: 0.82,
                          delay: duration,
                          times: [0, 0.39, 0.59, 1],
                          ease: EASE,
                          opacity: { duration: 0.04, delay: duration },
                        }
                      : { duration: 0 }
                  }
                  aria-hidden={!dealing}
                >
                  <div
                    className="absolute inset-0 m-auto"
                    style={{
                      width: `${Math.min(100, ((current.width / current.height) * 100 * 4) / 3)}%`,
                      height: `${Math.min(100, (current.height / current.width) * 75)}%`,
                    }}
                  >
                    <AnimatePresence>
                      <TurnCard
                        key={current.id}
                        item={current}
                        behind={pulled.slice(index + 1, index + 3)}
                        remaining={pulled.length - index}
                        enabled={dealing}
                        next={next}
                      />
                    </AnimatePresence>
                  </div>
                </motion.div>
                {!dealing && (
                  <Wrapper
                    art={ownedPack?.image ?? PACK_ART}
                    tearing={!sealed}
                    duration={duration}
                    onTear={tear}
                    onOpened={() => setStage('dealing')}
                  />
                )}
              </div>
            </div>
            {dealing && !reduce && SPECTACULAR.has(current.rarityLabel?.toLowerCase() ?? '') && (
              <Confetti key={current.id} seed={current.id} />
            )}
            {focused ? (
              <div
                data-controls
                className="mx-auto flex h-11 w-full max-w-md shrink-0 items-center justify-center gap-3"
              >
                {dealing ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon-xl"
                      aria-label="Previous card"
                      disabled={!index}
                      onClick={previous}
                    >
                      <ChevronLeft />
                    </Button>
                    <p aria-live="polite" className="flex-1 truncate text-center font-semibold">
                      {current.shortName}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon-xl"
                      aria-label={last ? 'See all cards' : 'Next card'}
                      onClick={next}
                    >
                      <ChevronRight />
                    </Button>
                  </>
                ) : (
                  <span className="text-sm text-white/65">
                    {sealed ? 'Tear from left to right or tap to open' : 'Opening…'}
                  </span>
                )}
              </div>
            ) : (
              <div
                className={cn(
                  'relative flex min-h-36 flex-col items-center justify-center gap-3 text-center',
                  stage === 'tearing' && 'invisible',
                )}
              >
                {dealing ? (
                  <>
                    <div className="flex gap-1" aria-hidden>
                      {pulled.map(({ id }, i) => (
                        <span
                          key={id}
                          className={cn(
                            'h-1 rounded-full transition-all duration-[var(--dur-quick)]',
                            i === index ? 'w-6 bg-brand' : i < index ? 'w-2 bg-white/55' : 'w-2 bg-white/15',
                          )}
                        />
                      ))}
                    </div>
                    <div aria-live="polite">
                      <p className="text-display text-2xl">{current.shortName}</p>
                      <p className="text-sm text-white/70 tabular-nums">
                        {current.rarityLabel && <span className="font-bold text-white">{current.rarityLabel} · </span>}
                        {ordinal(current.rank)} rarest · {formatBsv(askingPrice(current))} BSV
                      </p>
                    </div>
                    <div className="flex w-full gap-2">
                      {index > 0 && (
                        <Button
                          variant="ghost"
                          size="xl"
                          className="bg-white/10 px-4"
                          aria-label="Previous card"
                          onClick={previous}
                        >
                          <ChevronLeft />
                        </Button>
                      )}
                      <Button variant="brand" size="xl" className="flex-1" onClick={next}>
                        {last ? 'See all cards' : 'Next card'} <ArrowRight />
                      </Button>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-white/65">
                      <Rotate3D className="size-4" /> Tap to flip · Pinch to zoom · Swipe up for next
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-display text-2xl">{sealed ? 'Tear from left to right' : 'Opening…'}</p>
                    <Button variant="brand" size="xl" className="w-full" disabled={!sealed} onClick={() => tear(0)}>
                      Open pack <ArrowRight />
                    </Button>
                    <p className="text-xs text-white/65">{pulled.length} cards inside</p>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </Tint>
    </InspectionDialog>
  );
}

function Wrapper({
  art,
  tearing,
  duration,
  onTear,
  onOpened,
}: {
  art: string;
  tearing: boolean;
  duration: number;
  onTear: (progress: number) => void;
  onOpened: () => void;
}) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const dragged = useRef(false);
  const cut = useMotionValue(0);
  const reduce = useReducedMotion();
  const tick = useRef(0);
  useMotionValueEvent(cut, 'change', (value) => {
    const notch = value >= 1 ? 5 : Math.floor(value * 5);
    if (notch > tick.current) haptic(notch === 5 ? 20 : 5);
    tick.current = notch;
  });
  const pull = useTransform(cut, [0, 0.65, 0.96, 1], [0, 3.2, 2.5, 0]);
  const dip = useTransform(cut, [0, 0.82, 1], ['0%', '4%', '0%']);
  const stretch = useTransform(cut, [0, 0.68, 0.96, 1], [1, 1.025, 1.018, 1]);
  const buckle = useTransform(cut, [0, 0.58, 0.95, 1], [0, -2.3, -1.5, 0]);
  const tip = useTransform(cut, [0, 1], ['-50%', '230%']);
  const tension = useTransform(cut, [0, 0.05, 0.95, 1], [0, 0.82, 0.85, 0]);
  const reflection = useTransform(cut, [0, 1], ['-42%', '42%']);
  const tornWidth = useTransform(cut, (value) => `inset(0 ${Math.max(4, 100 - value * 100)}% 0 4%)`);
  // Generation 3 supplies an illustration. Give it a foil sleeve, while
  // the photographed launchpad wrapper already has its own crimped edges.
  const illustrated = art !== PACK_ART;
  const face = (
    <span className={cn('absolute inset-0', illustrated && 'overflow-hidden rounded-sm bg-[#191320]')}>
      <Image src={art} alt="" fill sizes="(max-width: 520px) 84vw, 620px" loading="eager" draggable={false} />
      {illustrated &&
        (['top', 'bottom'] as const).map((side) => (
          <span
            key={side}
            className="absolute inset-x-0 h-[6%]"
            style={{
              [side]: 0,
              background:
                'repeating-linear-gradient(90deg,#fff3 0 1px,#0004 2px 3px),linear-gradient(95deg,#393541,#aca6b4,#393541)',
            }}
          />
        ))}
      <span className="absolute inset-0 overflow-hidden">
        <motion.span
          className="absolute inset-y-0 -inset-x-[40%]"
          style={{
            background:
              'linear-gradient(107deg, transparent 40%, #fff2 45%, #fffc 48%, #a5eeff55 50%, transparent 55%)',
            x: reflection,
            opacity: 0.24,
          }}
        />
      </span>
    </span>
  );

  return (
    <motion.button
      type="button"
      style={{ rotate: pull, y: dip, scaleX: stretch, skewX: buckle, transformOrigin: '50% 85%' }}
      aria-label="Tear open pack"
      disabled={tearing}
      className="absolute z-20 -inset-y-[5%] inset-x-[5%] touch-none cursor-grab select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, width: e.currentTarget.offsetWidth };
        dragged.current = false;
      }}
      onPointerMove={(e) => {
        if (start.current === null || !e.isPrimary) return;
        const dx = e.clientX - start.current.x;
        if (Math.abs(dx) > 6) dragged.current = true;
        if (!reduce) cut.set(Math.min(1, Math.max(0, dx / start.current.width)));
      }}
      onPointerUp={(e) => {
        if (start.current === null || !e.isPrimary) return;
        const dx = e.clientX - start.current.x;
        const threshold = start.current.width * 0.25;
        start.current = null;
        if (dx > threshold) onTear(cut.get());
        else cut.set(0);
      }}
      onLostPointerCapture={() => {
        if (start.current) {
          start.current = null;
          cut.set(0);
        }
      }}
      onPointerCancel={() => {
        start.current = null;
        cut.set(0);
      }}
      onClick={(e) => {
        if (!e.detail || !dragged.current) onTear(0);
      }}
    >
      <FoilStrip progress={cut} torn={tearing} duration={duration}>
        {face}
      </FoilStrip>
      <motion.span
        className="absolute inset-0"
        initial={false}
        animate={
          tearing
            ? {
                y: ['0%', '-2%', '10%', '148%', '148%'],
                rotate: [0, -3, -1, 9, 9],
                scaleX: [1, 0.96, 1.01, 0.92, 0.92],
                opacity: 0,
              }
            : { y: '0%', rotate: 0, scaleX: 1, opacity: 1 }
        }
        transition={{
          duration: 0.84,
          delay: duration,
          times: [0, 0.1, 0.22, 0.7, 1],
          ease: ['easeOut', 'easeIn', 'easeIn', 'linear'],
          opacity: { delay: duration + 0.39, duration: 0.16 },
        }}
        onAnimationComplete={() => {
          if (tearing) onOpened();
        }}
      >
        <span className="absolute inset-0" style={{ clipPath: TORN }}>
          {face}
          {/* Short creases follow the stress point. Only this small patch
              moves over the printed body, leaving the artwork intact. */}
          <motion.span
            className="absolute top-[11%] left-0 h-[20%] w-[36%]"
            style={{
              x: tip,
              opacity: tension,
              background:
                'conic-gradient(from 90deg at 50% 0%, transparent 8deg, #fff6 28deg, #0005 34deg, transparent 42deg, #fff5 65deg, #0004 72deg, transparent 94deg, #fff7 112deg, #0005 118deg, transparent 126deg, #fff5 147deg, transparent 174deg)',
              maskImage: 'radial-gradient(ellipse 50% 100% at 50% 0%, black, transparent)',
            }}
          />
          <motion.span className="absolute inset-0" style={{ clipPath: tornWidth }}>
            <span
              className="absolute inset-0 translate-y-[1.5px]"
              style={{
                clipPath: STRIP,
                background: 'repeating-linear-gradient(115deg, #777f89, #fff 4px, #aec4cd 7px, #ede9de 12px)',
              }}
            />
          </motion.span>
        </span>
      </motion.span>
    </motion.button>
  );
}

function Summary({
  pulled,
  best,
  onClose,
}: {
  pulled: Collectible[];
  best: Collectible | undefined;
  onClose: () => void;
}) {
  const total = pulled.reduce((sum, item) => sum + askingPrice(item), 0);
  const collection = best ? getCollection(best.collection) : undefined;

  return (
    <motion.div
      className="flex w-full flex-col gap-5"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="text-center">
        <h2 className="text-display text-[1.7rem] text-white">{pulled.length} cards, yours</h2>
        <p className="mt-1 text-[0.85rem] text-white/60 tabular-nums">
          Worth about {formatBsv(total)} BSV · {formatUsd(usd(total))}
        </p>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {pulled.map((item) => (
          <Link
            key={item.id}
            href={`/collectible/${encodeURIComponent(item.id)}`}
            className="relative aspect-[3/4] overflow-hidden rounded-lg"
          >
            <Image src={item.thumb} alt={item.shortName} fill sizes="64px" className="object-cover" />
          </Link>
        ))}
      </div>

      {best ? (
        <p className="text-center text-[0.8rem] text-white/60">
          Best pull: <span className="font-semibold text-white">{best.shortName}</span>
          {best.rarityLabel ? ` · ${best.rarityLabel}` : ''}
          {collection ? ` · ${ordinal(best.rank)} of ${collection.items.length}` : ''}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button variant="brand" size="xl" className="flex-1" asChild>
          <Link href="/collection/champions">See them in your collection</Link>
        </Button>
        <Button variant="secondary" size="xl" className="bg-white/10 text-white" onClick={onClose}>
          Done
        </Button>
      </div>
    </motion.div>
  );
}
