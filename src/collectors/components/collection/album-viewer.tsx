'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { createContext, useContext } from 'react';

import type { DeckArt as Collectible } from '../accounts/deck-viewer';
type Collection = {
  name: string;
  palette: { stops: string[] };
  aspect: 'square' | 'portrait' | 'landscape';
  category: string;
};
type AlbumAccount = { id: string; name: string };
type Lookup = (slug: string) => Collection | undefined;
type Cover = (back: boolean) => React.ReactNode;
const Inspect = createContext<((id: string) => void) | undefined>(undefined);
import { cn } from '@/lib/utils';

/**
 * The album.
 *
 * A third way to look at the same collectibles, and the one that is about
 * neither searching nor comparing: nine pockets to a page, a set to a chapter,
 * and covers front and back. A grid is for finding something. An album is for
 * showing somebody.
 *
 * The turn is the point, so it is built the way a page actually turns rather
 * than as a slide. One leaf hinges on the LEFT edge of the page and swings out
 * over the left of the frame; the page arriving is already drawn underneath,
 * so it is revealed by the leaf lifting rather than appearing after it lands.
 *
 * How far through a turn is deliberately not React state. It lives in a ref
 * and is written straight to the DOM: a turn is twenty-five frames, and
 * twenty-five re-renders of eighteen images is a different thing entirely from
 * twenty-five style writes. The curl shadow depends on it too, and a shadow
 * read off state is a shadow that never appears, because state jumps from 0 to
 * 1 while the transform is still in between and sin(0) and sin(π) are both
 * nothing.
 *
 * Swipe, tap a side, or use the arrow keys. All three go through the same
 * `turnTo`, so the page moves identically however you asked for it.
 */

/** Pockets to a page. Three by three, which is what a real sheet holds. */
const PER_PAGE = 9;
/** Past this a drag is a turn rather than a scroll. */
const DRAG_THRESHOLD = 12;
/**
 * Width over height of a page.
 *
 * Fixed, and it has to be: the leaf is the same element as the page under it,
 * so a sheet that sized itself to its own set would change the height of the
 * thing mid-turn. This is the figure three rows of card-shaped sleeves want.
 * A set of square art uses less of it and the grid centres in what is left,
 * which reads as a margin rather than as a gap.
 */
const ASPECT = 0.73;

/**
 * The sleeve, per set.
 *
 * A real album is bought for the shape of the thing going in it, and the sets
 * here are not one shape: the Patent Fortress is square, a trading card is
 * not. One sleeve shape for everything means either a square crop of a card or
 * a square card with a hand's width of air under it, so the sheet takes the
 * shape of the set it is a sheet of and the grid centres whatever is left.
 */
const SLEEVE = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
} as const;

type Page =
  | { kind: 'front' }
  | { kind: 'back' }
  | {
      kind: 'pocket';
      set: Collection;
      items: Collectible[];
      /** Which sheet of this set, and how many it runs to. */
      part: number;
      parts: number;
    };

/** One page per nine, one chapter per set, in the order the shelf is in. */
function paginate(items: Collectible[], getCollection: Lookup): Page[] {
  const bySet = new Map<string, Collectible[]>();
  for (const item of items) {
    const list = bySet.get(item.collection);
    if (list) list.push(item);
    else bySet.set(item.collection, [item]);
  }

  const pages: Page[] = [{ kind: 'front' }];
  for (const [slug, list] of bySet) {
    const set = getCollection(slug);
    if (!set) continue;
    const parts = Math.ceil(list.length / PER_PAGE);
    for (let part = 0; part < parts; part++) {
      pages.push({
        kind: 'pocket',
        set,
        items: list.slice(part * PER_PAGE, part * PER_PAGE + PER_PAGE),
        part,
        parts,
      });
    }
  }
  pages.push({ kind: 'back' });
  return pages;
}

export function AlbumViewer({
  items,
  account,
  remembered,
  setAlbumPage,
  getCollection,
  cover,
  inspect,
}: {
  items: Collectible[];
  account: AlbumAccount;
  remembered: Record<string, number>;
  setAlbumPage: (id: string, page: number) => void;
  getCollection: Lookup;
  cover: Cover;
  inspect?: (id: string) => void;
}) {
  const pages = useMemo(() => paginate(items, getCollection), [items, getCollection]);
  // Opens at the front and goes to where it was left a frame later. Reading
  // the stored page during the first render would have the server draw the
  // cover and the client draw sheet nine, which React would rather we did not
  // do; and jumping rather than turning is right anyway, because this is
  // finding your place rather than a page being turned.
  const [index, setIndex] = useState(0);
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const at = remembered[account.id] ?? 0;
    if (!at) return;
    const id = requestAnimationFrame(() => setIndex(Math.max(0, Math.min(at, pages.length - 1))));
    return () => cancelAnimationFrame(id);
  }, [remembered, account.id, pages.length]);

  /** Land on a page, and remember it for the next time this deck is opened. */
  const land = useCallback(
    (at: number) => {
      setIndex(at);
      setAlbumPage(account.id, at);
    },
    [account.id, setAlbumPage],
  );
  const [turning, setTurning] = useState<'next' | 'prev' | null>(null);
  const reduced = useReducedMotion();
  const labelId = useId();

  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // The leaf is painted by hand, so everything the painter touches is a ref.
  const leaf = useRef<HTMLDivElement>(null);
  const frontShade = useRef<HTMLSpanElement>(null);
  const backShade = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const frame = useRef(0);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const paint = useCallback((at: number, direction: 'next' | 'prev') => {
    progress.current = at;
    // Both directions hinge on the same edge. Forward swings the page you are
    // on out to the left; back brings the one before it home from there.
    const angle = direction === 'next' ? -180 * at : -180 * (1 - at);

    // How far past flat the leaf is, either way. Everything below is a
    // function of this rather than of progress, because a turn forward and a
    // turn back are the same movement run in opposite directions and should
    // not need two sets of numbers.
    const turned = Math.abs(angle) / 180;

    // Past square on, the leaf is leaving the frame: it keeps rotating but
    // gives up its weight, so the page arriving underneath is uncovered by
    // something dissolving rather than by a board swinging out of shot. The
    // curve is deliberately slow to start, so the first half of the turn is
    // still solid paper.
    const leaving = turned <= 0.5 ? 1 : 1 - Math.pow((turned - 0.5) / 0.5, 1.4) * 0.88;

    if (leaf.current) {
      leaf.current.style.transform = `rotateY(${angle}deg)`;
      leaf.current.style.opacity = `${leaving}`;
    }
    // Hardest square in the middle of the turn and gone at both ends, which is
    // what a sheet standing on its edge actually does.
    const curl = Math.sin(at * Math.PI) * 0.55;
    if (frontShade.current) frontShade.current.style.opacity = `${curl}`;
    if (backShade.current) backShade.current.style.opacity = `${curl}`;
  }, []);

  const stop = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  useEffect(() => stop, [stop]);

  /** Carry the leaf the rest of the way, in the time the rest of the way is worth. */
  const settle = useCallback(
    (to: 0 | 1, direction: 'next' | 'prev', done: () => void) => {
      stop();
      const from = progress.current;
      const distance = Math.abs(to - from);
      if (distance < 0.001) {
        done();
        return;
      }
      const duration = Math.max(220, Math.min(560, 560 * distance));
      const started = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - started) / duration);
        // In, through, settle, and a longer settle than lift: a sheet
        // leaves the hand quickly and arrives slowly, and the fade it is
        // carrying needs the back half of the turn to happen in.
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.6) / 2;
        paint(from + (to - from) * eased, direction);
        if (t < 1) {
          frame.current = requestAnimationFrame(step);
        } else {
          frame.current = 0;
          done();
        }
      };
      frame.current = requestAnimationFrame(step);
    },
    [paint, stop],
  );

  const turnTo = useCallback(
    (direction: 'next' | 'prev') => {
      const target = direction === 'next' ? index + 1 : index - 1;
      if (target < 0 || target >= pages.length) return;
      if (frame.current) return;

      if (reduced) {
        land(target);
        return;
      }

      progress.current = 0;
      setTurning(direction);
      // One frame, so the leaf exists and is at rest before it moves. Painting
      // into an element that is not mounted is a turn that starts halfway.
      frame.current = requestAnimationFrame(() => {
        paint(0, direction);
        settle(1, direction, () => {
          land(target);
          setTurning(null);
        });
      });
    },
    [index, pages.length, reduced, paint, settle, land],
  );

  // The arrow keys, because an album is a thing you page through and a phone
  // prototype is mostly looked at on a desktop.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        target?.closest('input, textarea, select, [contenteditable], [role="menu"], [role="dialog"], dialog')
      )
        return;
      if (event.key === 'ArrowRight') turnTo('next');
      else if (event.key === 'ArrowLeft') turnTo('prev');
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turnTo]);

  /* ------------------------------------------------------------- the drag */
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    at: number;
    axis: 'unknown' | 'x' | 'y';
    direction: 'next' | 'prev' | null;
  } | null>(null);

  function onPointerDown(event: React.PointerEvent) {
    if (frame.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      axis: 'unknown',
      direction: null,
    };
  }

  function onPointerMove(event: React.PointerEvent) {
    const state = drag.current;
    if (!state || state.id !== event.pointerId || !width) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;

    if (state.axis === 'unknown') {
      if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
      if (reduced) {
        drag.current = null;
        return;
      }
      // Vertical first: the album sits inside a scrolling screen, and a page
      // that eats an upward flick is a page nobody can get past.
      state.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (state.axis === 'y') {
        drag.current = null;
        return;
      }
      state.direction = dx < 0 ? 'next' : 'prev';
      const target = state.direction === 'next' ? index + 1 : index - 1;
      if (target < 0 || target >= pages.length) {
        drag.current = null;
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      progress.current = 0;
      setTurning(state.direction);
      return;
    }

    if (state.axis !== 'x' || !state.direction) return;
    const travelled = state.direction === 'next' ? -dx : dx;
    paint(Math.min(1, Math.max(0, travelled / width)), state.direction);
  }

  function endDrag(event: React.PointerEvent) {
    const state = drag.current;
    drag.current = null;
    if (!state || state.id !== event.pointerId) return;

    if (event.type === 'pointercancel') {
      if (state.direction) settle(0, state.direction, () => setTurning(null));
      return;
    }
    if (state.axis === 'unknown') {
      // A tap that landed on a card is a tap on that card. Without this the
      // same press opens the collectible and turns the page out from under it.
      if ((event.target as HTMLElement).closest('a,button')) return;
      // Otherwise: which side decides which way, and the impossible direction
      // becomes the possible one, so a tap is never a dead tap.
      const box = event.currentTarget.getBoundingClientRect();
      let direction: 'next' | 'prev' = event.clientX - box.left > box.width / 2 ? 'next' : 'prev';
      if (direction === 'next' && index >= pages.length - 1) direction = 'prev';
      if (direction === 'prev' && index <= 0) direction = 'next';
      turnTo(direction);
      return;
    }
    if (state.axis !== 'x' || !state.direction) return;

    const direction = state.direction;
    const target = direction === 'next' ? index + 1 : index - 1;
    // Velocity, not position: a fast flick is a turn, and a slow drag that
    // stops two thirds of the way is not.
    const dx = event.clientX - state.x;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - state.at);
    const completes = progress.current > 0.5 || speed > 0.5;

    settle(completes ? 1 : 0, direction, () => {
      if (completes) land(target);
      setTurning(null);
    });
  }

  /* ------------------------------------------------------------ the faces */
  // Forward, the page arriving is already underneath. Back, the page you are
  // on stays put and the leaf lands on top of it.
  const beneath = turning === 'next' ? pages[index + 1] : pages[index];
  const face = turning === 'next' ? pages[index] : pages[index - 1];

  const height = width ? Math.round(width / ASPECT) : 0;
  const page = pages[Math.min(index, pages.length - 1)];

  return (
    /* The folio the sheets live in, rather than a page floating on the app's
       background. Everything is inside it, controls included: a binder you
       hold is one object, and the row of buttons under the page is printed on
       the same hide as the cover. */
    <Inspect.Provider value={inspect}>
      <section
        className="leather relative overflow-hidden rounded-[1.7rem] px-2.5 pt-2.5 pb-2.5 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.95)]"
        aria-labelledby={labelId}
      >
        <span aria-hidden className="leather-grain pointer-events-none absolute inset-0" />
        <span aria-hidden className="stitch pointer-events-none absolute inset-1.5 rounded-[1.4rem]" />

        <h2 id={labelId} className="sr-only">
          {account.name} as an album
        </h2>

        <div ref={stage} className="relative" style={{ perspective: width ? `${width * 5}px` : undefined }}>
          <div
            className="relative touch-pan-y select-none"
            style={{ height: height || undefined, transformStyle: 'preserve-3d' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {height ? (
              <>
                <div
                  key={reduced ? index : undefined}
                  className={cn('absolute inset-0', reduced && 'animate-in fade-in duration-150')}
                >
                  {beneath ? <PageFace page={beneath} cover={cover} /> : null}
                </div>

                {turning && face ? (
                  <div
                    ref={leaf}
                    className="absolute inset-0 origin-left will-change-transform"
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: 'rotateY(0deg)',
                      opacity: 1,
                      zIndex: 10,
                    }}
                  >
                    <span className="absolute inset-0 block [backface-visibility:hidden]">
                      <PageFace page={face} cover={cover} />
                      <span
                        ref={frontShade}
                        aria-hidden
                        style={{ opacity: 0 }}
                        className="pointer-events-none absolute inset-0 rounded-[1.2rem] bg-gradient-to-r from-black/55 via-black/10 to-transparent"
                      />
                    </span>
                    {/* The reverse of a sheet: nine empty pockets, because that
                      is what the back of a binder page is. */}
                    <span
                      className="absolute inset-0 block [backface-visibility:hidden]"
                      style={{ transform: 'rotateY(180deg)' }}
                    >
                      <PageBack />
                      <span
                        ref={backShade}
                        aria-hidden
                        style={{ opacity: 0 }}
                        className="pointer-events-none absolute inset-0 rounded-[1.2rem] bg-gradient-to-l from-black/55 via-black/10 to-transparent"
                      />
                    </span>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        {/* Where you are, and the two other ways to move. */}
        <div className="relative mt-2.5 flex items-center justify-between gap-3 px-1">
          <Step label="Previous page" disabled={index <= 0} onClick={() => turnTo('prev')}>
            <ChevronLeft className="size-[1.15rem]" />
          </Step>
          <p className="min-w-0 flex-1 truncate text-center text-[0.78rem] font-semibold text-white/60">
            {page?.kind === 'pocket' ? (
              <>
                {page.set.name}
                {page.parts > 1 ? (
                  <span className="font-normal tabular-nums">
                    {' '}
                    · sheet {page.part + 1} of {page.parts}
                  </span>
                ) : null}
              </>
            ) : page?.kind === 'front' ? (
              'Front cover'
            ) : (
              'Back cover'
            )}
          </p>
          <Step label="Next page" disabled={index >= pages.length - 1} onClick={() => turnTo('next')}>
            <ChevronRight className="size-[1.15rem]" />
          </Step>
        </div>

        {/* One tick a page. Swiping is the gesture; this is the map. */}
        <div className="relative mt-2 flex items-center justify-center gap-1">
          {pages.map((p, i) => (
            <span
              key={i}
              aria-hidden
              className={cn(
                'h-1 rounded-full transition-[width,background-color] duration-[var(--dur-quick)]',
                i === index ? 'w-4 bg-brand' : 'w-1 bg-white/20',
                p.kind !== 'pocket' && i !== index && 'bg-white/35',
              )}
            />
          ))}
        </div>
      </section>
    </Inspect.Provider>
  );
}

function Step({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/10 transition-colors hover:bg-white/20 disabled:opacity-25"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ pages */

function PageFace({ page, cover }: { page: Page; cover: Cover }) {
  if (page.kind === 'front') return cover(false);
  if (page.kind === 'back') return cover(true);
  return <Sheet page={page} />;
}

/** The ground every page shares: card stock, bound on the left. */
export function Leaf({
  children,
  className,
  style,
  /**
   * Whether this is a sheet in the rings or one of the boards they hang from.
   *
   * A board is not punched and not stitched down its hinge: the holes are what
   * the sheets are held by, and drawing them on the cover says the cover is a
   * page, which it is not.
   */
  sheet = true,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  sheet?: boolean;
}) {
  return (
    <div
      style={style}
      className={cn(
        'relative flex size-full flex-col overflow-hidden rounded-[1.2rem] bg-surface shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)]',
        sheet && 'ring-1 ring-white/10 ring-inset',
        className,
      )}
    >
      {/* The binding. Darker at the hinge, and on a sheet the ring holes
          punched through it: the one detail that says album rather than card. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/45 via-black/15 to-transparent"
      />
      {sheet ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-[0.62rem] flex flex-col justify-evenly py-7"
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className="block size-1.5 rounded-full bg-black/55 ring-1 ring-white/10" />
          ))}
        </span>
      ) : null}
      {children}
    </div>
  );
}

function Sheet({ page }: { page: Extract<Page, { kind: 'pocket' }> }) {
  const [ground] = page.set.palette.stops;
  // Nine always, so the last sheet of a set reads as a sheet with room left
  // rather than a short grid.
  const slots = Array.from({ length: PER_PAGE }, (_, i) => page.items[i]);

  return (
    <Leaf>
      {/* The set's own colour, wiped across the head of the sheet. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-30"
        style={{ background: `linear-gradient(to bottom, ${ground}, transparent)` }}
      />

      <div className="relative flex shrink-0 items-baseline justify-between gap-2 py-2.5 pr-3.5 pl-7">
        <p className="min-w-0 truncate text-[0.8rem] font-bold">{page.set.name}</p>
        <p className="shrink-0 text-[0.62rem] font-semibold tracking-wide text-muted-foreground uppercase tabular-nums">
          {page.items.length} held
        </p>
      </div>

      <div className="relative grid min-h-0 flex-1 grid-cols-3 content-center gap-1.5 pr-3 pl-6">
        {slots.map((item, i) => (
          <Pocket key={item?.id ?? `empty-${i}`} item={item} shape={SLEEVE[page.set.aspect]} />
        ))}
      </div>

      {/* The foot of the sheet. Not filler: where a set that uses less of the
          page would otherwise leave a hole, this is the thing an album prints
          along the bottom of every page. */}
      <div className="relative flex shrink-0 items-baseline justify-between gap-2 pt-2 pr-3.5 pb-2.5 pl-7">
        <p className="min-w-0 truncate text-[0.6rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
          {page.set.category}
        </p>
        <p className="shrink-0 text-[0.6rem] font-semibold text-muted-foreground tabular-nums">
          {page.part + 1} / {page.parts}
        </p>
      </div>
    </Leaf>
  );
}

/** One sleeve. Gloss across it either way, because a sleeve is plastic. */
function Pocket({ item, shape = SLEEVE.portrait }: { item?: Collectible; shape?: string }) {
  const inspect = useContext(Inspect);
  const body = (
    <>
      {item ? (
        // Contained, always. The sleeve is one shape and the sets are not:
        // covering a square piece into a card-shaped pocket throws away the
        // two edges a trading card keeps its name and its numbers on.
        <span className="absolute inset-[7%] flex items-center justify-center">
          <Image
            src={item.thumb}
            alt=""
            width={item.width}
            height={item.height}
            sizes="130px"
            className="max-h-full w-auto max-w-full rounded-[0.22rem] object-contain"
          />
        </span>
      ) : null}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,transparent_38%,rgba(255,255,255,0.12)_47%,rgba(255,255,255,0.02)_56%,transparent_70%)]"
      />
    </>
  );

  if (!item) {
    return (
      <span
        className={cn(
          'relative block rounded-[0.45rem] bg-black/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-white/[0.07]',
          shape,
        )}
      >
        {body}
      </span>
    );
  }

  const className = cn(
    'relative block rounded-[0.45rem] bg-black/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/10 transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] hover:scale-[1.03]',
    shape,
  );
  return inspect ? (
    <button type="button" className={cn(className, 'w-full')} aria-label={item.name} onClick={() => inspect(item.id)}>
      {body}
    </button>
  ) : (
    <Link href={`/collectible/${encodeURIComponent(item.id)}`} aria-label={item.name} className={className}>
      {body}
    </Link>
  );
}

/**
 * The reverse of a sheet.
 *
 * Empty pockets and nothing to read, on the hide rather than on card stock:
 * what you are looking at mid-turn is the sheet's own back with the cover
 * showing through from behind it.
 */
function PageBack() {
  return (
    <Leaf className="leather">
      <span aria-hidden className="leather-grain pointer-events-none absolute inset-0" />
      <div className="relative grid flex-1 grid-cols-3 content-center gap-1.5 p-3 pl-6">
        {Array.from({ length: PER_PAGE }, (_, i) => (
          <Pocket key={i} />
        ))}
      </div>
    </Leaf>
  );
}
