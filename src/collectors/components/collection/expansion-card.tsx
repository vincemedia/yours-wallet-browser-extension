import Image from '@/image';
import Link from '@/link';
import { Tint } from '@/components/tint';
import type { Expansion } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One release of a set, as a tile.
 *
 * A card game sells its expansions on their logos, so where there is a logo it
 * is the whole tile and the set's own artwork sits behind it, washed back far
 * enough to be a ground rather than a picture. Where there is no logo the
 * artwork takes the tile and the name is printed on it.
 *
 * The code in the corner is the one a card prints on itself. It is the thing a
 * collector reads first on a physical card, and the fastest way to tell two
 * releases apart when both logos are gold.
 */
export function ExpansionCard({
  expansion,
  href,
  owned,
  priority = false,
}: {
  expansion: Expansion;
  href: string;
  /** How many of this release you hold, for the line under the name. */
  owned: number;
  priority?: boolean;
}) {
  const [ground, bright, deep] = expansion.palette.stops;

  return (
    <Tint stops={expansion.palette.stops} intensity={0.9}>
      <Link
        href={href}
        className="group relative block w-full overflow-hidden rounded-[1.4rem] bg-[var(--tint-raised)] transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.98]"
      >
        <div
          className="relative flex aspect-[5/4] w-full items-center justify-center overflow-hidden p-4"
          style={{ background: `linear-gradient(155deg, ${ground}, ${deep})` }}
        >
          <Image
            src={expansion.art.image}
            alt=""
            fill
            sizes="(max-width: 448px) 46vw, 206px"
            priority={priority}
            className={cn(
              'object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]',
              expansion.logo && 'scale-110 opacity-35 blur-[3px]',
            )}
          />
          {expansion.logo ? (
            <>
              <span
                aria-hidden
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(160deg, ${deep}cc, ${ground}99)`,
                }}
              />
              <Image
                src={expansion.logo.image}
                alt={expansion.name}
                width={expansion.logo.width}
                height={expansion.logo.height}
                priority={priority}
                className="relative w-[86%] drop-shadow-[0_8px_18px_rgba(0,0,0,0.6)]"
              />
            </>
          ) : (
            <span
              aria-hidden
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, ${deep} 4%, transparent 62%)`,
              }}
            />
          )}

          <span
            className="absolute top-2 left-2 rounded-md px-1.5 py-0.5 text-[0.58rem] font-bold tracking-[0.1em] text-white/85 uppercase backdrop-blur-sm"
            style={{ background: `${deep}cc` }}
          >
            {expansion.code}
          </span>
        </div>

        <div className="px-3 py-2.5">
          <p className="overflow-hidden text-[0.92rem] leading-tight font-bold text-ellipsis whitespace-nowrap">
            {expansion.name}
          </p>
          <p className="mt-0.5 text-[0.7rem] text-muted-foreground tabular-nums">
            {owned > 0 ? (
              <>
                <span style={{ color: bright }} className="font-semibold">
                  {owned}
                </span>{' '}
                of {expansion.count}
              </>
            ) : (
              `${expansion.count} ${expansion.count === 1 ? 'card' : 'cards'}`
            )}
          </p>
        </div>
      </Link>
    </Tint>
  );
}
