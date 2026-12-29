'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { AnimatePresence, motion, useTransform, useReducedMotion, useSpring } from 'motion/react';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Maximize2, Rotate3D, SwatchBook, X } from 'lucide-react';
import { YoursLogo, YoursMark } from '@/components/brand/logo';
import { InspectionDialog } from '@/components/collectible/inspection-dialog';
import { haptic } from '@/lib/haptic';
import { CollectionBack } from '@/components/collectible/collection-back';
import { TurnCard } from '@/components/collectible/turn-card';
import { Button } from '@/components/ui/button';
import { Tint } from '@/components/tint';
import { useTurn } from '@/components/use-turn';
import styles from './deck-box.module.css';

import BoringAvatar from 'boring-avatars';
import type { Collectible } from '@/lib/types';

export type DeckArt = Pick<
  Collectible,
  'id' | 'name' | 'shortName' | 'image' | 'thumb' | 'width' | 'height' | 'collection' | 'rarityLabel'
> & { palette: { stops: string[] } };
export type Finish = 'Matte' | 'Gloss' | 'Metallic';

export function DeckViewer({
  account,
  visible,
  finish,
  onFinish,
  onCollection,
  collectionLabel = 'Collection',
}: {
  account: { name: string; avatarSeed: string; avatarItem?: string | null };
  visible: DeckArt[];
  finish: Finish;
  onFinish?: (finish: Finish) => void;
  onCollection?: () => void;
  collectionLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLSpanElement>(null);
  const [editing, setEditing] = useState(false);
  const reduce = useReducedMotion();
  const draw = useSpring(0, { stiffness: 320, damping: 28 });
  const scale = useRef(1);
  const origin = useRef<DOMRect | undefined>(undefined);
  const inspection = useRef<HTMLDivElement>(null);
  const cover = visible.find((item) => item.id === account.avatarItem) ?? visible[0];
  const contents = visible.filter((item) => item !== cover);
  if (cover) contents.push(cover);
  const cards = contents.slice(0, 5);
  const item = index === null ? undefined : contents[index];

  const browse = () => {
    if (!contents.length) return;
    origin.current = front.current?.getBoundingClientRect();
    setEditing(false);
    haptic();
    setExpanded(true);
    setIndex(0);
  };

  // Start inspection at the actual position of the card, including a
  // partial pull, in either the compact deck or the expanded view.
  useLayoutEffect(() => {
    const node = inspection.current;
    const from = origin.current;
    if (!node || !from) return;
    origin.current = undefined;
    if (reduce) return;
    const to = node.getBoundingClientRect();
    const dx = from.left - to.left + (from.width - to.width) / 2;
    const dy = from.top - to.top + (from.height - to.height) / 2;
    if (!to.width || !to.height || !from.width || !from.height) return;
    node.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transform: 'none' },
      ],
      { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' },
    );
  }, [index, reduce]);

  const { yaw, pitch, handlers } = useTurn({
    inspect: browse,
    draw(distance) {
      if (distance) draw.jump(Math.min(122, distance / (expanded ? scale.current : 1)));
      else draw.set(0);
    },
    toggle(event) {
      // The exposed part of the top card is a shortcut into inspection.
      // Measure in screen coordinates after rotation and stage scaling.
      const bounds = front.current?.getBoundingClientRect();
      if (
        open &&
        bounds &&
        event.detail &&
        event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY < bounds.top + 0.35 * bounds.height
      ) {
        browse();
        return;
      }
      setOpen(!open);
      haptic();
    },
  });
  const sheen = useTransform(yaw, [-65, 0, 65], ['-74%', '-18%', '74%']);

  function step(delta: number) {
    if (index !== null && contents.length > 1) {
      setIndex((index + contents.length + delta) % contents.length);
    }
  }

  function close() {
    setIndex(null);
    setExpanded(false);
    setEditing(false);
  }

  // Fit the whole hinge arc, including the corners during a turn.
  useLayoutEffect(() => {
    const node = stage.current;
    if (!expanded || !node) return;
    const fit = () => {
      scale.current = Math.min(node.clientWidth / 210, node.clientHeight / 285, 3.4);
      node.style.setProperty('--box-scale', String(scale.current));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [expanded]);

  const print = cover ? (
    <Image
      src={cover.image}
      loading="eager"
      alt=""
      fill
      sizes={expanded ? '900px' : '290px'}
      draggable={false}
      className="object-cover"
    />
  ) : (
    <span className="absolute inset-0 grid place-items-center overflow-hidden bg-[#073830]">
      <BoringAvatar
        name={account.avatarSeed}
        colors={['#a1ff8b', '#34d399', '#109464', '#1b3a77', '#0c0d10']}
        size={260}
        variant="marble"
        square
      />
    </span>
  );

  const backPrint = (
    <>
      <span className={styles.print} />
      <span className={styles.fold}>{print}</span>
      <span className={styles.fold}>{print}</span>
    </>
  );

  const box = (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`${open ? 'Close' : 'Open'} ${account.name} deck box`}
      className={`relative grid w-full cursor-grab place-items-center select-none active:cursor-grabbing ${expanded ? 'h-full touch-none' : 'h-[17.25rem] touch-pan-y'}`}
      {...handlers}
    >
      <span className={styles.scale}>
        <motion.span
          aria-hidden
          className={styles.box}
          data-open={open}
          data-finish={finish}
          style={
            { '--yaw': yaw, '--pitch': pitch, '--sheen': sheen } as React.ComponentProps<typeof motion.span>['style']
          }
        >
          <span className={styles.back}>
            {backPrint}
            <span className={styles.bookplate}>
              <YoursMark id="deck-back" className="h-7" />
              <span>{account.name}</span>
            </span>
          </span>
          <span className={styles.floor} />
          <span className={styles.tabLeft} />
          <span className={styles.tabRight} />
          {cards.map((card, i) => (
            <motion.span
              key={card.id}
              ref={i === 0 ? front : undefined}
              className={styles.card}
              style={
                {
                  '--depth': `${23 - i * 10}px`,
                  '--pull': i === 0 ? draw : 0,
                  '--offset': `${[0, -0.8, 0.6, -0.45, 0.3][i]}px`,
                  '--lift': `${-30 - i * 3.4}px`,
                  '--wait': `${0.68 + i * 0.022}s`,
                  zIndex: `calc(${7 - i} + var(--reverse) * ${2 * i - 4})`,
                } as React.ComponentProps<typeof motion.span>['style']
              }
            >
              <Image
                src={expanded ? card.image : card.thumb}
                loading="eager"
                fill
                alt=""
                sizes={expanded ? '480px' : '144px'}
                draggable={false}
                className="object-cover"
              />
              <span className={styles.cardReverse}>
                <CollectionBack item={card} small />
              </span>
              {i === 0 && open && <span data-draw="" className={styles.grip} />}
            </motion.span>
          ))}
          {/* The lid and the sleeve share a print and meet at the back seam. */}
          {[false, true].map((lid) => (
            <span key={String(lid)} className={lid ? styles.lid : styles.body}>
              <span className={styles.left}>
                <span className={styles.print}>{print}</span>
                {!lid && (
                  <span className={styles.band}>
                    <YoursMark id="deck-spine" className="h-5" />
                  </span>
                )}
              </span>
              <span className={styles.right}>
                <span className={styles.print}>{print}</span>
              </span>
              {lid && <span className={styles.rearLid}>{backPrint}</span>}
              {lid && (
                <span className={styles.top}>
                  <span className={styles.print}>{print}</span>
                </span>
              )}
              <span className={styles.face}>
                <span className={styles.print}>{print}</span>
                {!lid && (
                  <YoursLogo className="absolute bottom-3 left-1/2 h-4 -translate-x-1/2 text-white" id="deck-print" />
                )}
              </span>
            </span>
          ))}
        </motion.span>
      </span>
    </button>
  );

  return (
    <Tint stops={cover?.palette.stops} className="relative overflow-hidden rounded-[1.6rem] bg-[var(--tint-surface)]">
      <div
        className="absolute inset-0 opacity-60"
        style={{ background: 'radial-gradient(ellipse at 50% 42%, var(--tint-glow), transparent 74%)' }}
      />
      {expanded ? <div className="h-[17.25rem]" /> : box}
      <Button
        size="icon-xl"
        variant="ghost"
        aria-label="Expand deck box"
        onClick={() => setExpanded(true)}
        className="absolute top-1 right-1 text-[var(--tint-foreground)]"
      >
        <Maximize2 />
      </Button>
      <div className="relative flex items-center justify-between gap-2 px-4 pb-4 text-[var(--tint-foreground)]">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{account.name}</p>
          <p className="flex items-center gap-1.5 text-xs text-[var(--tint-muted-foreground)]">
            <Rotate3D className="size-3.5" />
            {open
              ? cards.length
                ? 'Pull a card up to inspect'
                : 'No visible collectibles'
              : 'Tap to open · Drag to turn'}
          </p>
        </div>
        {open && cards.length ? (
          <Button variant="brand" className="min-h-11 rounded-full px-4" onClick={browse}>
            View cards <ChevronRight />
          </Button>
        ) : (
          <Link
            onClick={
              onCollection
                ? (event) => {
                    event.preventDefault();
                    onCollection();
                  }
                : undefined
            }
            href="/collection"
            className="flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-[var(--tint-raised)] px-3.5 text-sm font-semibold"
          >
            {collectionLabel} <ArrowUpRight className="size-4" />
          </Link>
        )}
      </div>
      {expanded && (
        <InspectionDialog immersive={!editing} title={account.name} onClose={close} onStep={step}>
          <div className="relative isolate mx-auto flex h-full min-h-[22rem] max-w-5xl flex-col overflow-hidden px-3 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div
              className="pointer-events-none absolute inset-0 -z-10"
              style={{
                background: `radial-gradient(ellipse at center, ${item?.palette.stops[0] ?? cover?.palette.stops[0] ?? '#47504a'}55, transparent 72%)`,
              }}
            />
            <div data-controls className="flex shrink-0 items-center gap-2">
              {item && (
                <Button variant="ghost" size="icon-xl" aria-label="Back to deck box" onClick={() => setIndex(null)}>
                  <ArrowLeft />
                </Button>
              )}
              <span className="ml-2 flex-1 truncate text-sm font-semibold text-white/70">{account.name}</span>
              {!item && onFinish && (
                <Button
                  variant="ghost"
                  size="icon-xl"
                  aria-label="Deck finish"
                  aria-expanded={editing}
                  onClick={() => setEditing(!editing)}
                >
                  <SwatchBook />
                </Button>
              )}
              <Button variant="ghost" size="icon-xl" aria-label="Close inspection" onClick={close}>
                <X />
              </Button>
            </div>
            <div
              ref={stage}
              className="relative grid min-h-0 flex-1 grid-cols-1 grid-rows-1 place-items-center [container-type:size]"
            >
              {editing && !item && onFinish && (
                <div
                  data-controls
                  role="group"
                  aria-label="Deck finish"
                  className="absolute! top-1 flex gap-1 rounded-full bg-black/60 p-1"
                >
                  {(['Matte', 'Gloss', 'Metallic'] as const).map((material) => (
                    <button
                      type="button"
                      key={material}
                      aria-pressed={finish === material}
                      className="min-h-10 rounded-full px-4 text-sm font-semibold text-white/75 aria-pressed:bg-white/15 aria-pressed:text-white"
                      onClick={() => onFinish(material)}
                    >
                      {material}
                    </button>
                  ))}
                </div>
              )}
              <AnimatePresence initial={false}>
                {item && index !== null ? (
                  <motion.div
                    key={item.id}
                    ref={inspection}
                    className="relative z-10 col-start-1 row-start-1"
                    style={{
                      aspectRatio: item.width / item.height,
                      width: `min(97cqw, ${(92 * item.width) / item.height}cqh)`,
                    }}
                    initial={index === 0 ? false : { y: '6%', opacity: 0 }}
                    animate={{ y: 0, scale: 1, rotateY: 0, opacity: 1 }}
                    exit={{ y: '-18%', opacity: 0, transition: { duration: 0.17 } }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <TurnCard item={item} next={() => step(1)} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="box"
                    className="absolute inset-0"
                    initial={{ y: '18%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: '40%', opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {box}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {item && index !== null ? (
              <div data-controls className="mx-auto flex w-full max-w-md items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon-xl"
                  aria-label="Previous collectible"
                  disabled={contents.length === 1}
                  onClick={() => step(-1)}
                >
                  <ChevronLeft />
                </Button>
                <div aria-live="polite" className="min-w-0 flex-1 text-center">
                  {onCollection ? (
                    <span className="block truncate font-semibold">{item.shortName}</span>
                  ) : (
                    <Link
                      className="flex items-center justify-center gap-1 font-semibold"
                      href={`/collectible/${encodeURIComponent(item.id)}`}
                    >
                      <span className="truncate">{item.shortName}</span>
                      <ArrowUpRight className="size-4 shrink-0" />
                    </Link>
                  )}
                  <p className="text-xs text-white/65">
                    {index + 1} of {contents.length} · Tap to flip · Pinch to zoom
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-xl"
                  aria-label="Next collectible"
                  disabled={contents.length === 1}
                  onClick={() => step(1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            ) : (
              <div data-controls className="flex h-12 items-center justify-center gap-4">
                {open && cards.length ? (
                  <>
                    <span className="text-sm text-white/70">Pull a card up</span>
                    <Button variant="brand" className="min-h-11 rounded-full px-5" onClick={browse}>
                      View cards <ChevronRight />
                    </Button>
                  </>
                ) : (
                  <span className="text-sm text-white/70">
                    {open ? 'No visible collectibles' : 'Tap to open · Drag to turn'}
                  </span>
                )}
              </div>
            )}
          </div>
        </InspectionDialog>
      )}
    </Tint>
  );
}
