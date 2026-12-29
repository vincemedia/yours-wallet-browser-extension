import { cn } from '@/lib/utils';
import { LOGO_VIEWBOX, MARK_PATHS, MARK_VIEWBOX, WORDMARK_PATH } from '@/components/brand/logo-paths';

/**
 * The four leaves share one gradient definition per instance. SVG gradient ids
 * are document-global, so every render needs its own or two logos on the same
 * page will fight over the same `url(#…)`.
 */
function LeafGradients({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-a`} x1="6.8" y1="160.9" x2="84.5" y2="222.3" gradientUnits="userSpaceOnUse">
        <stop stopColor="#109464" />
        <stop offset="0.51" stopColor="#5FE493" />
        <stop offset="1" stopColor="#A1FF8B" />
      </linearGradient>
      <linearGradient id={`${id}-b`} x1="20.5" y1="141.4" x2="84.2" y2="146.8" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A1FF8B" />
        <stop offset="0.51" stopColor="#5FE493" />
        <stop offset="1" stopColor="#109464" />
      </linearGradient>
      <linearGradient id={`${id}-c`} x1="129.2" y1="34.6" x2="90.9" y2="93.7" gradientUnits="userSpaceOnUse">
        <stop stopColor="#109464" />
        <stop offset="0.33" stopColor="#5FE493" />
        <stop offset="0.6" stopColor="#A1FF8B" />
        <stop offset="1" stopColor="#1A9E6A" />
      </linearGradient>
      <linearGradient id={`${id}-d`} x1="52.9" y1="67.9" x2="70.2" y2="18.6" gradientUnits="userSpaceOnUse">
        <stop stopColor="#109464" />
        <stop offset="0.51" stopColor="#5FE493" />
        <stop offset="1" stopColor="#A1FF8B" />
      </linearGradient>
    </defs>
  );
}

const SUFFIX = ['a', 'b', 'c', 'd'] as const;

export function Leaves({
  idPrefix,
  maskPrefix,
}: {
  idPrefix: string;
  /** Reveals each leaf through `url(#<maskPrefix>-<i>)`, for AnimatedMark. */
  maskPrefix?: string;
}) {
  return (
    <>
      <LeafGradients id={idPrefix} />
      {MARK_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={`url(#${idPrefix}-${SUFFIX[i]})`}
          mask={maskPrefix ? `url(#${maskPrefix}-${i})` : undefined}
        />
      ))}
    </>
  );
}

/**
 * The mark alone — four green leaves, no wordmark. Square-ish, so it holds up
 * as an avatar, a favicon or a 16px row icon.
 */
export function YoursMark({
  className,
  title = 'Yours',
  id = 'ym',
}: {
  className?: string;
  title?: string;
  id?: string;
}) {
  return (
    <svg viewBox={MARK_VIEWBOX} className={cn('h-8 w-auto', className)} role="img" aria-label={title} fill="none">
      <Leaves idPrefix={id} />
    </svg>
  );
}

/**
 * The full lockup. The wordmark is `currentColor` rather than the white it
 * ships as, so one component serves both themes — set the colour on the parent.
 */
export function YoursLogo({
  className,
  title = 'Yours',
  id = 'yl',
}: {
  className?: string;
  title?: string;
  id?: string;
}) {
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={cn('h-7 w-auto text-foreground', className)}
      role="img"
      aria-label={title}
      fill="none"
    >
      <Leaves idPrefix={id} />
      <path d={WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}
