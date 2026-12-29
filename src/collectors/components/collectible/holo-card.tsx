'use client';

import Image from '@/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CardBack } from '@/components/collectible/card-back';
import { rarityInk } from '@/components/collectible/trait-mark';
import { cn } from '@/lib/utils';

/**
 * The card, catching the light.
 *
 * Two layers over the artwork: a holographic sweep whose hue runs with the
 * tilt, and a specular highlight that tracks the pointer. Both are driven by
 * CSS custom properties written straight to the element rather than by React
 * state — a tilt that re-renders a tree on every pointermove is a tilt that
 * stutters, and this is the one interaction in the app that has to feel like
 * glass.
 *
 * On a phone there is no pointer, so it follows the gyroscope instead. iOS
 * gates that behind a permission prompt, which is only worth asking for when
 * someone has actually tapped the card — so it is requested on first touch and
 * never on load. Until that is answered — and on the Androids that never fire
 * `deviceorientation` at all — a finger dragged across the card tilts it, so
 * there is always something under the thumb.
 *
 * A touch has no `pointerleave`, which is the whole difficulty: the gesture
 * that starts a scroll starts on the artwork, and without a reset the card is
 * left skewed at whatever angle the finger let go at, with the foil stopped
 * mid-sweep. So a touch tilts only while it is held and falls back to square
 * when it lifts or is taken away, while a mouse keeps its tilt until it
 * actually leaves the card.
 *
 * Until the artwork lands the card is face down. The sweep over an empty frame
 * is a magenta rectangle — `color-dodge` against nothing is the gradient's own
 * first stop — which is a worse answer to "what is this?" than the back of a
 * card everybody already recognises.
 */

const MAX_TILT = 13;

export function HoloCard({
  src,
  alt,
  width,
  height,
  priority = false,
  className,
  /** Foil intensity, 0–1. Commons get a whisper, mythics get the full sweep. */
  foil = 0.5,
  /** The colour of the card's cut edge. Its tier, where it has one. */
  edge = EDGE_DEFAULT,
  rounded = 'rounded-[1.4rem]',
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
  foil?: number;
  edge?: string;
  rounded?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [motionReady, setMotionReady] = useState(false);
  /** Set by the first reading that actually arrives, not by the permission. */
  const gyroLive = useRef(false);
  const [loaded, setLoaded] = useState(false);

  const apply = useCallback((x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', `${(-y * MAX_TILT).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * MAX_TILT).toFixed(2)}deg`);
    el.style.setProperty('--px', `${(50 + x * 50).toFixed(1)}%`);
    el.style.setProperty('--py', `${(50 + y * 50).toFixed(1)}%`);
    el.style.setProperty('--hue', `${(x * 160).toFixed(0)}deg`);
  }, []);

  const reset = useCallback(() => apply(0, 0), [apply]);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    // Once the phone is driving the tilt, a finger on the glass is a second
    // hand on the same wheel. The gyroscope wins — but only once it has
    // actually said something. Permission granted on a tablet with no gyro
    // would otherwise leave the card with no input at all.
    if (gyroLive.current && e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    apply(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1);
  }

  /** A finger lifting — or a scroll taking the gesture — puts the card back. */
  function onPointerRelease(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') reset();
  }

  /** Ask for the gyroscope only once a finger has landed on the card. */
  async function enableMotion() {
    if (motionReady) return;
    type Gate = { requestPermission?: () => Promise<'granted' | 'denied'> };
    const gate = DeviceOrientationEvent as unknown as Gate;
    if (typeof gate?.requestPermission === 'function') {
      try {
        if ((await gate.requestPermission()) !== 'granted') return;
      } catch {
        return;
      }
    }
    setMotionReady(true);
  }

  useEffect(() => {
    if (!motionReady) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onOrient = (e: DeviceOrientationEvent) => {
      // Safari delivers a reading with every field null when there is no
      // sensor behind it, which is not the phone saying "flat".
      if (e.gamma == null && e.beta == null) return;
      gyroLive.current = true;
      const gamma = Math.max(-30, Math.min(30, e.gamma ?? 0)) / 30;
      const beta = Math.max(-30, Math.min(30, (e.beta ?? 0) - 45)) / 30;
      apply(gamma, beta);
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      gyroLive.current = false;
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, [motionReady, apply]);

  return (
    <div
      className={cn('[perspective:1100px]', className)}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onPointerUp={onPointerRelease}
      onPointerCancel={onPointerRelease}
      onTouchStart={enableMotion}
    >
      {/* The tilt lives out here, where nothing is clipped, so the card can
          have a thickness behind it. `overflow-hidden` flattens a 3D context,
          which is why the artwork and the extrusion cannot be siblings inside
          the same box. */}
      <div
        ref={ref}
        className="relative"
        style={
          {
            '--rx': '0deg',
            '--ry': '0deg',
            '--px': '50%',
            '--py': '50%',
            '--hue': '0deg',
            transform: 'rotateX(var(--rx)) rotateY(var(--ry))',
            transformStyle: 'preserve-3d',
            transition: 'transform var(--dur-quick) var(--ease-out-soft)',
          } as React.CSSProperties
        }
      >
        {/*
          The cut edge: five plates stacked backwards, each a little darker.
          A card is a physical object with a side to it, and the side of a
          graded card is the first thing a collector looks at. The colour is
          the tier, so a mythic has a gold edge and a common a grey one, which
          is the one piece of rarity you can read with the card face down.
        */}
        {EDGE_PLATES.map((z, i) => (
          <span
            key={z}
            aria-hidden
            className={cn('absolute inset-0 -z-10', rounded)}
            style={{
              background: edge,
              filter: `brightness(${(0.82 - i * 0.11).toFixed(2)})`,
              transform: `translateZ(-${z}px)`,
            }}
          />
        ))}

        <div className={cn('group relative overflow-hidden shadow-[0_32px_70px_-28px_rgba(0,0,0,0.9)]', rounded)}>
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            priority={priority}
            onLoad={() => setLoaded(true)}
            className={cn(
              'h-auto w-full select-none transition-opacity duration-[var(--dur-base)]',
              !loaded && 'opacity-0',
            )}
            draggable={false}
          />

          {!loaded ? <CardBack className="absolute inset-0" rounded={rounded} waiting /> : null}

          {/* the holographic sweep: diagonal bands whose hue runs with the tilt */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-color-dodge"
            style={{
              opacity: loaded ? foil * 0.55 : 0,
              filter: 'hue-rotate(var(--hue)) saturate(1.6)',
              backgroundImage:
                'repeating-linear-gradient(105deg, rgba(255,0,128,0.35) 0%, rgba(255,214,0,0.3) 12%, rgba(0,255,196,0.32) 24%, rgba(0,140,255,0.3) 36%, rgba(180,0,255,0.35) 48%, rgba(255,0,128,0.35) 60%)',
              backgroundSize: '260% 260%',
              backgroundPosition: 'var(--px) var(--py)',
              transition: 'background-position var(--dur-quick) var(--ease-out-soft)',
            }}
          />

          {/* the specular highlight, following the finger */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light"
            style={{
              backgroundImage:
                'radial-gradient(42% 42% at var(--px) var(--py), rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 68%)',
              transition: 'background-image var(--dur-instant) linear',
            }}
          />

          {/* a thin lit edge, so the card reads as an object and not a picture */}
          <span aria-hidden className={cn('pointer-events-none absolute inset-0 ring-1 ring-white/12', rounded)} />
        </div>
      </div>
    </div>
  );
}

/** How deep the card is, one plate at a time. */
const EDGE_PLATES = [4, 8, 12, 16, 20];

/** No tier, no colour: a card edge is grey before it is anything else. */
const EDGE_DEFAULT = '#c9cfce';

/**
 * The colour of a card's side.
 *
 * The same ladder the rarity disc uses, so the edge of a card and the dot
 * beside its name are never two different opinions about the same tier.
 */
export function edgeFor(rarity: string | null | undefined): string {
  return (rarity ? rarityInk(rarity) : null) ?? EDGE_DEFAULT;
}

/** How much foil a rarity earns. Commons should not shimmer like mythics. */
export function foilFor(rarity: string | null | undefined): number {
  if (!rarity) return 0.22;
  const key = rarity.toLowerCase();
  if (['mythic', 'mythical', 'diamond'].includes(key)) return 1;
  if (['legendary', 'award'].includes(key)) return 0.82;
  if (['epic', 'super rare', 'platinum'].includes(key)) return 0.66;
  if (['rare', 'gold', 'counterfeit', 'credential'].includes(key)) return 0.48;
  if (['uncommon'].includes(key)) return 0.32;
  return 0.2;
}
