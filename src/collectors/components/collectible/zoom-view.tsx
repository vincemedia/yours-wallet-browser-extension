'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Maximize2, Minus, Plus, Rotate3d, X } from 'lucide-react';
import { ModelView } from '@/components/collectible/model-view';
import { Button } from '@/components/ui/button';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Looking closely at the artwork.
 *
 * Collectors inspect. A card with a holo sweep and a tilt is lovely from a
 * distance and useless if you cannot read the mint number in the corner, so
 * this is the other half: a plain, full-bleed image you can get right into.
 *
 * Every input does the obvious thing —
 *   wheel / trackpad pinch  zoom toward the cursor, not the centre
 *   drag                    pan, once there is something to pan to
 *   two-finger pinch        zoom around the midpoint of the two fingers
 *   double tap or click     snap between fit and 2.5×
 *   tap beside the artwork  out, the way a lightbox should
 *   escape                  out
 *   0                       back to fit
 *
 * Transform is written straight to the node and the whole gesture runs outside
 * React. Panning a 1200px image through component state drops frames on a
 * phone, and this is the one screen where the response has to be exact.
 */

const MIN = 1;
const MAX = 6;
/** How close and how far the camera may get, in the 3D viewer. */
const MIN_FAR = 1.5;
const MAX_FAR = 5.5;
const DOUBLE_TAP_MS = 280;

interface View {
  scale: number;
  x: number;
  y: number;
}

export function ZoomView({ item, onClose }: { item: Collectible; onClose: () => void }) {
  // A collectible that ships geometry gets the geometry here too. The flat
  // viewer below is built around panning a bitmap, and pointing it at a still
  // of a 3D object would be inspecting the photograph rather than the thing.
  if (item.model) return <ModelZoom item={item} onClose={onClose} />;
  return <FlatZoom item={item} onClose={onClose} />;
}

/**
 * The 3D one.
 *
 * Same frame, same close, same three controls at the foot, and they do the
 * nearest thing the object has to zooming: the camera comes in and goes out.
 * Drag orbits, pinch and wheel dolly, double tap puts it back where it
 * started, which is one more way than the sheet on the card screen had.
 */
function ModelZoom({ item, onClose }: { item: Collectible; onClose: () => void }) {
  const [far, setFar] = useState(2.6);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === '0') setFar(2.6);
      else if (e.key === '+' || e.key === '=') setFar((d) => Math.max(MIN_FAR, d / 1.3));
      else if (e.key === '-') setFar((d) => Math.min(MAX_FAR, d * 1.3));
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name}, in three dimensions`}
      // The app's own ground rather than near-black. The model stands in a
      // lit tent now, and a lit tent floating in a black void is a lightbox
      // somebody left in a cupboard.
      className="fixed inset-0 z-[60] flex flex-col bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <header className="relative z-10 flex items-start justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="truncate text-[0.95rem] font-bold text-balance">{item.shortName}</p>
          <p className="truncate text-[0.74rem] text-muted-foreground">glTF, inscribed with the collectible</p>
        </div>
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Close"
          onClick={onClose}
          className="shrink-0 backdrop-blur-xl"
        >
          <X className="size-[1.1rem]" />
        </Button>
      </header>

      {/* The tent, here and not on the card: this is the screen somebody
          opened to look at the object, and a lit room is the difference
          between an object and a cut-out. On the card it would be a second
          background inside a card that already has one. */}
      <ModelView
        src={item.model!}
        distance={far}
        onDistanceChange={setFar}
        min={MIN_FAR}
        max={MAX_FAR}
        stage
        className="mx-4 min-h-0 flex-1 overflow-hidden rounded-[1.6rem]"
      />

      <footer className="relative z-10 flex items-center justify-center gap-2 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Further away"
          className="backdrop-blur-xl"
          onClick={() => setFar((d) => Math.min(MAX_FAR, d * 1.3))}
        >
          <Minus className="size-[1.1rem]" />
        </Button>
        <Button
          variant="secondary"
          size="xl"
          aria-label="Back to where it started"
          className="min-w-[6.5rem] backdrop-blur-xl"
          onClick={() => setFar(2.6)}
        >
          <Rotate3d className="size-4" />
          Reset
        </Button>
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Closer"
          className="backdrop-blur-xl"
          onClick={() => setFar((d) => Math.max(MIN_FAR, d / 1.3))}
        >
          <Plus className="size-[1.1rem]" />
        </Button>
      </footer>

      <p className="pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-[0.68rem] text-muted-foreground">
        Drag to turn it · pinch or scroll to come closer · double tap to reset
      </p>
    </motion.div>
  );
}

function FlatZoom({ item, onClose }: { item: Collectible; onClose: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);

  // The gesture effect binds listeners, takes focus and locks the body, so it
  // must not re-run just because the parent handed down a fresh arrow function.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const view = useRef<View>({ scale: 1, x: 0, y: 0 });
  // Rounded to a twentieth so a pinch does not re-render on every frame, and
  // so the readout does not flicker through numbers nobody asked for.
  const [scale, setScale] = useState(1);
  const zoomed = scale > 1.02;

  /** Keep the image from being dragged off into open space. */
  const clamp = useCallback((next: View): View => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return next;
    const scale = Math.min(MAX, Math.max(MIN, next.scale));
    // At scale 1 the image fits, so there is no slack in either direction.
    const slackX = (box.width * (scale - 1)) / 2;
    const slackY = (box.height * (scale - 1)) / 2;
    return {
      scale,
      x: Math.min(slackX, Math.max(-slackX, next.x)),
      y: Math.min(slackY, Math.max(-slackY, next.y)),
    };
  }, []);

  const apply = useCallback(
    (next: View, animate = false) => {
      const settled = clamp(next);
      view.current = settled;
      const node = surface.current;
      if (!node) return;
      node.style.transition = animate ? 'transform var(--dur-base) var(--ease-out-soft)' : 'none';
      node.style.transform = `translate3d(${settled.x}px, ${settled.y}px, 0) scale(${settled.scale})`;
      setScale(Math.round(settled.scale * 20) / 20);
    },
    [clamp],
  );

  /** Zoom about a point, so what is under the cursor stays under the cursor. */
  const zoomAt = useCallback(
    (factor: number, clientX: number, clientY: number, animate = false) => {
      const box = stage.current?.getBoundingClientRect();
      if (!box) return;
      const { scale, x, y } = view.current;
      const next = Math.min(MAX, Math.max(MIN, scale * factor));
      const ratio = next / scale;
      const originX = clientX - box.left - box.width / 2;
      const originY = clientY - box.top - box.height / 2;
      apply(
        {
          scale: next,
          x: originX - (originX - x) * ratio,
          y: originY - (originY - y) * ratio,
        },
        animate,
      );
    },
    [apply],
  );

  const toggle = useCallback(
    (clientX: number, clientY: number) => {
      if (view.current.scale > 1.02) {
        apply({ scale: 1, x: 0, y: 0 }, true);
      } else {
        zoomAt(2.5, clientX, clientY, true);
      }
    },
    [apply, zoomAt],
  );

  // Pointer handling lives in an effect so wheel can be non-passive — without
  // that the browser scrolls the page behind the viewer while you zoom.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;

    const pointers = new Map<number, { x: number; y: number }>();
    let pinchStart: { distance: number; scale: number } | null = null;
    let lastTap = 0;
    let down: { x: number; y: number } | null = null;

    /**
     * Scrolling out, past the end of out.
     *
     * Zooming back to fit and then carrying on is the same gesture that closes
     * the card this opened from, and the obvious thing to do when you have
     * finished looking. Accumulated rather than fired on the first notch past
     * the stop, so the tail of the flick that got you back to fit does not
     * throw the screen away with it.
     */
    let pushed = 0;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY > 0 && view.current.scale <= MIN + 0.01) {
        pushed += e.deltaY;
        if (pushed > 150) {
          pushed = 0;
          close.current();
        }
        return;
      }
      pushed = 0;
      // Trackpad pinch arrives as ctrl+wheel; both want the same response.
      zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      node.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      down = { x: e.clientX, y: e.clientY };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchStart = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: view.current.scale };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const previous = pointers.get(e.pointerId);
      if (!previous) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && pinchStart) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const factor = (distance / pinchStart.distance) * (pinchStart.scale / view.current.scale);
        zoomAt(factor, (a.x + b.x) / 2, (a.y + b.y) / 2);
        return;
      }

      if (pointers.size === 1 && view.current.scale > 1.02) {
        apply({
          ...view.current,
          x: view.current.x + (e.clientX - previous.x),
          y: view.current.y + (e.clientY - previous.y),
        });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = null;

      // A still tap in the letterbox beside the artwork closes, which is what
      // every lightbox has taught people to expect. Bounded by the image's own
      // rect rather than by the event target, because the pan surface covers
      // the whole stage and would swallow it.
      const still = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8;
      down = null;
      const art = picture.current?.getBoundingClientRect();
      if (
        still &&
        art &&
        (e.clientX < art.left || e.clientX > art.right || e.clientY < art.top || e.clientY > art.bottom)
      ) {
        close.current();
        return;
      }

      const now = Date.now();
      if (now - lastTap < DOUBLE_TAP_MS) {
        toggle(e.clientX, e.clientY);
        lastTap = 0;
      } else {
        lastTap = now;
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key === '0') apply({ scale: 1, x: 0, y: 0 }, true);
    };

    node.addEventListener('wheel', onWheel, { passive: false });
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('pointermove', onPointerMove);
    node.addEventListener('pointerup', onPointerUp);
    node.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Take focus so the keys work without a click first, and hand it back to
    // whatever opened the viewer on the way out.
    const opener = document.activeElement as HTMLElement | null;
    node.focus({ preventScroll: true });

    return () => {
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('pointerdown', onPointerDown);
      node.removeEventListener('pointermove', onPointerMove);
      node.removeEventListener('pointerup', onPointerUp);
      node.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [apply, zoomAt, toggle]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name}, full size`}
      className="fixed inset-0 z-[60] flex flex-col bg-black/96"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <header className="relative z-10 flex items-start justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="truncate text-[0.95rem] font-bold text-white text-balance">{item.shortName}</p>
          <p className="truncate text-[0.74rem] text-white/50 tabular-nums">
            {item.width} × {item.height}
            {item.mintNumber ? ` · #${item.mintNumber}` : ''}
          </p>
        </div>
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Close"
          onClick={onClose}
          className="shrink-0 bg-white/10 backdrop-blur-xl"
        >
          <X className="size-[1.1rem]" />
        </Button>
      </header>

      <div
        ref={stage}
        tabIndex={-1}
        className={cn(
          'relative flex-1 touch-none overflow-hidden outline-none select-none',
          zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in',
        )}
      >
        <div ref={surface} className="absolute inset-0 flex items-center justify-center will-change-transform">
          {/* A plain img, not next/image: this is the one place the full file is
              wanted at its own size, and a fill-container would fight the
              transform for control of the box. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={picture}
            src={item.image}
            alt={item.name}
            width={item.width}
            height={item.height}
            draggable={false}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      </div>

      <footer className="relative z-10 flex items-center justify-center gap-2 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Zoom out"
          className="bg-white/10 backdrop-blur-xl"
          onClick={() => {
            const box = stage.current?.getBoundingClientRect();
            if (box) zoomAt(1 / 1.6, box.left + box.width / 2, box.top + box.height / 2, true);
          }}
        >
          <Minus className="size-[1.1rem]" />
        </Button>
        <Button
          variant="secondary"
          size="xl"
          aria-label="Fit to screen"
          className="min-w-[6.5rem] bg-white/10 backdrop-blur-xl tabular-nums"
          onClick={() => apply({ scale: 1, x: 0, y: 0 }, true)}
        >
          <Maximize2 className="size-4" />
          {zoomed ? `${Math.round(scale * 100)}%` : 'Fit'}
        </Button>
        <Button
          variant="secondary"
          size="icon-xl"
          aria-label="Zoom in"
          className="bg-white/10 backdrop-blur-xl"
          onClick={() => {
            const box = stage.current?.getBoundingClientRect();
            if (box) zoomAt(1.6, box.left + box.width / 2, box.top + box.height / 2, true);
          }}
        >
          <Plus className="size-[1.1rem]" />
        </Button>
      </footer>

      <p className="pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-[0.68rem] text-white/35">
        {zoomed
          ? 'Drag to pan · double tap to fit · tap beside the art to close'
          : 'Pinch or scroll to zoom · double tap to fill'}
      </p>
    </motion.div>
  );
}
