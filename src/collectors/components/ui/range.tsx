'use client';

import { cn } from '@/lib/utils';

/**
 * The app's one slider.
 *
 * `range-brand` in `app/globals.css` only works if the element tells it how
 * far along it is — the filled half of the track is a background sized from
 * `--range`, because a gradient cannot be clipped by a pseudo-element's value.
 * Getting that wrong leaves a slider that looks fine at the midpoint and wrong
 * everywhere else, which is exactly the kind of thing that stays wrong in the
 * two places nobody checked. So the arithmetic lives here and the callers pass
 * numbers.
 */
export function Range({
  value,
  min,
  max,
  step,
  onChange,
  label,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** The accessible name — a bare slider reads as "slider" and nothing else. */
  label: string;
  className?: string;
}) {
  const share = Math.min(1, Math.max(0, (value - min) / (max - min || 1)));
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      className={cn('range-brand w-full', className)}
      // Twice, in two shapes. The track masks with a percentage; Firefox's
      // progress element has to divide by the same figure, and `calc` cannot
      // divide by a percentage.
      style={{
        ['--range' as string]: `${(share * 100).toFixed(2)}%`,
        ['--range-n' as string]: share.toFixed(4),
      }}
    />
  );
}
