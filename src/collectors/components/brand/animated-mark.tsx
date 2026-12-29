import { Leaves } from '@/components/brand/logo';
import { MARK_GROWTH } from '@/components/brand/logo-growth';
import { MARK_VIEWBOX } from '@/components/brand/logo-paths';
import { cn } from '@/lib/utils';

/**
 * The bamboo, drawing and retracting on a perfect loop. The splash, and every
 * loading state in the app.
 *
 * Nothing scales. Each shoot is revealed along its own centreline by a stroked
 * mask whose dash grows from nothing to the full length, so the segment
 * extends through its arc the way a shoot actually extends: the artwork is
 * always at full size, and only how much of it has arrived changes.
 *
 * The four run as one gesture. Each starts where the last finished, climbing
 * from the ground, around the lower ring and up through the upper one. They
 * retract in reverse and tip first, so the loop reads as a breath rather than
 * a restart.
 */

/** Growth order: index into MARK_PATHS, earliest first. */
const ORDER = [0, 1, 3, 2];

/** Share of the cycle each phase occupies. */
const GROW_STAGGER = 0.085;
const GROW_SPAN = 0.19;
const HOLD_UNTIL = 0.58;
const RETRACT_STAGGER = 0.07;
const RETRACT_SPAN = 0.15;

/** Hidden and shown, as dash lengths on a path normalised to 1. */
const NONE = '0 2';
const ALL = '1 2';

function keyframesFor(scopeId: string): string {
  const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
  const blocks = ORDER.map((leaf, step) => {
    const growFrom = step * GROW_STAGGER;
    const growTo = growFrom + GROW_SPAN;
    // Last out is first back: the tip of the newest shoot goes first.
    const backFrom = HOLD_UNTIL + (ORDER.length - 1 - step) * RETRACT_STAGGER;
    const backTo = Math.min(1, backFrom + RETRACT_SPAN);

    return `
@keyframes ${scopeId}-${leaf} {
  0%, ${pct(growFrom)} { stroke-dasharray: ${NONE}; }
  ${pct(growTo)}, ${pct(backFrom)} { stroke-dasharray: ${ALL}; }
  ${pct(backTo)}, 100% { stroke-dasharray: ${NONE}; }
}
#${scopeId} [data-shoot="${leaf}"] {
  animation: ${scopeId}-${leaf} var(--mark-cycle) var(--ease-in-out-soft) infinite;
}`;
  });

  return `
#${scopeId} [data-shoot] { will-change: stroke-dasharray; }
@media (prefers-reduced-motion: reduce) {
  #${scopeId} [data-shoot] { animation: none !important; stroke-dasharray: none; }
}
${blocks.join('\n')}`;
}

export function AnimatedMark({
  className,
  cycle = '3.4s',
  id = 'yours-grow',
  label = 'Loading',
}: {
  className?: string;
  /** Length of one draw-and-retract loop. */
  cycle?: string;
  /** Must be unique if two of these share a page. */
  id?: string;
  label?: string;
}) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: keyframesFor(id) }} />
      <svg
        id={id}
        viewBox={MARK_VIEWBOX}
        className={cn('h-12 w-auto', className)}
        style={{ ['--mark-cycle' as string]: cycle }}
        role="img"
        aria-label={label}
        fill="none"
      >
        <defs>
          {MARK_GROWTH.map((shoot, i) => (
            <mask key={i} id={`${id}-m-${i}`} maskUnits="userSpaceOnUse" x="-40" y="-40" width="230" height="300">
              {/* Butt caps, because the end of the dash is the growing front
                  and a round cap would put a bead of leaf ahead of it. */}
              <path
                data-shoot={i}
                d={shoot.d}
                stroke="#fff"
                strokeWidth={shoot.width}
                strokeLinecap="butt"
                strokeLinejoin="round"
                fill="none"
                pathLength={1}
                strokeDasharray={NONE}
              />
            </mask>
          ))}
        </defs>
        <Leaves idPrefix={`${id}-g`} maskPrefix={`${id}-m`} />
      </svg>
    </>
  );
}

/**
 * Full-bleed loading screen. The mark sits slightly above centre because a
 * perfectly centred logo reads as low on a tall phone.
 */
export function YoursLoader({ message, className }: { message?: string; className?: string }) {
  return (
    <div className={cn('flex min-h-[60vh] flex-col items-center justify-center gap-5 pb-[8vh]', className)}>
      <AnimatedMark className="h-16" />
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
