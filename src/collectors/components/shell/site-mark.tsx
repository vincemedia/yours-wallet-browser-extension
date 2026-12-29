import type { Site } from '@/lib/data/sign-ins';
import { cn } from '@/lib/utils';

/**
 * A website, as a mark.
 *
 * An initial on the site's own colour rather than a favicon. Every one of
 * these is somebody else's brand and we hold artwork for none of them, so a
 * borrowed logo would be a guess rendered at full confidence.
 */
export function SiteMark({ site, size = 40, className }: { site: Site; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        background: site.color,
        fontSize: size * 0.42,
        borderRadius: size * 0.3,
      }}
      className={cn('grid shrink-0 place-items-center font-bold text-white ring-1 ring-white/15', className)}
    >
      {site.initial}
    </span>
  );
}
