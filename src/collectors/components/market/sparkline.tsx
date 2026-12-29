'use client';

import { useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Thirty days in fourteen millimetres, or ninety in a card.
 *
 * No axes and no grid: at this size both are noise, and the only question the
 * line answers at a glance is "up or down, and how jagged". Drawn as a filled
 * area so it still reads when the line itself is a hair.
 *
 * `interactive` adds the one thing a glance cannot give you — the number under
 * your finger. Pointer events rather than hover alone, because the chart is on
 * a phone more often than not and holding a line is the gesture people already
 * know from every other wallet.
 *
 * The line is always drawn from the same number of points, whatever it was
 * handed. That is what lets a week become a quarter by growing rather than by
 * being replaced: two paths can only be interpolated between if they have the
 * same commands in the same order, and a seven-day series and a ninety-day one
 * do not. Readout still indexes the real series, so what you hold is a day
 * that happened rather than a point between two of them.
 */

const WIDTH = 100;
const HEIGHT = 36;
/** Enough to keep ninety days legible, few enough to interpolate cheaply. */
const SAMPLES = 72;
/** Long enough to read as the same line moving, short enough not to wait. */
const SHIFT = { duration: 0.5, ease: [0.4, 0, 0.2, 1] as const };

function resample(values: number[], n: number): number[] {
  if (values.length === n) return values;
  const last = values.length - 1;
  return Array.from({ length: n }, (_, i) => {
    const at = (i / (n - 1)) * last;
    const lo = Math.floor(at);
    const hi = Math.min(last, lo + 1);
    return values[lo] + (values[hi] - values[lo]) * (at - lo);
  });
}

export function Sparkline({
  values,
  className,
  color = 'var(--brand-mint)',
  strokeWidth = 1.6,
  interactive = false,
  format,
  label,
}: {
  values: number[];
  className?: string;
  color?: string;
  strokeWidth?: number;
  /** Follow the pointer and read out the value under it. */
  interactive?: boolean;
  /** How to write the value being read out. */
  format?: (value: number) => string;
  /** What to call the point — usually how long ago it was. */
  label?: (index: number, length: number) => string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  // Unique per instance. Two charts that happened to share a low and a length
  // used to share a gradient id, and the second one took the first one's ramp.
  const id = useId();

  if (values.length < 2) return <span className={className} />;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  // 3px of padding top and bottom so the stroke is never clipped.
  const yOf = (v: number) => HEIGHT - 3 - ((v - min) / span) * (HEIGHT - 6);
  const xOf = (i: number, length: number) => (i / (length - 1)) * WIDTH;

  const drawn = resample(values, SAMPLES);
  const line = drawn.map((v, i) => `${i ? 'L' : 'M'}${xOf(i, SAMPLES).toFixed(1)} ${yOf(v).toFixed(1)}`).join(' ');
  const area = `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;

  const held = at == null ? null : ([xOf(at, values.length), yOf(values[at])] as const);

  function track(clientX: number) {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const share = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setAt(Math.round(share * (values.length - 1)));
  }

  const chart = (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="size-full overflow-visible"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity="0.32" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* initial={false}: a chart that draws itself in every time it mounts is
          a chart that draws itself in on every scroll. It only moves when the
          numbers under it do. */}
      <motion.path d={area} fill={`url(#${id})`} initial={false} animate={{ d: area }} transition={SHIFT} />
      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={false}
        animate={{ d: line }}
        transition={SHIFT}
      />
      {held ? (
        <>
          <line
            x1={held[0]}
            y1={0}
            x2={held[0]}
            y2={HEIGHT}
            stroke={color}
            strokeWidth={1}
            strokeOpacity={0.45}
            vectorEffect="non-scaling-stroke"
          />
          {/* Drawn as a scaled-down circle in a stretched viewBox would be an
              ellipse, so the dot is a stroked line with a round cap instead. */}
          <line
            x1={held[0]}
            y1={held[1]}
            x2={held[0]}
            y2={held[1]}
            stroke={color}
            strokeWidth={7}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </>
      ) : null}
    </svg>
  );

  if (!interactive) return <div className={cn('relative', className)}>{chart}</div>;

  return (
    <div
      ref={box}
      className={cn('relative touch-none', className)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        track(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) {
          track(e.clientX);
        }
      }}
      onPointerUp={() => setAt(null)}
      onPointerCancel={() => setAt(null)}
      onPointerLeave={() => setAt(null)}
    >
      {chart}
      {at != null ? (
        <div
          className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-surface-raised px-2 py-1 text-center shadow-[0_10px_24px_-10px_rgba(0,0,0,0.8)] ring-1 ring-border"
          // Pinned inside the box, so reading the first or last point does not
          // hang the label off the edge of the card.
          style={{ left: `clamp(2.2rem, ${(at / (values.length - 1)) * 100}%, calc(100% - 2.2rem))` }}
        >
          <p className="text-[0.78rem] leading-none font-bold tabular-nums">
            {format ? format(values[at]) : values[at].toFixed(2)}
          </p>
          {label ? (
            <p className="mt-0.5 text-[0.62rem] leading-none text-muted-foreground">{label(at, values.length)}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
