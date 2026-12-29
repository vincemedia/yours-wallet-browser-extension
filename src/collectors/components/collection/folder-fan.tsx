import Image from '@/image';
import { allCollectibles } from '@/lib/data/collections';
import { rng } from '@/lib/rng';

/**
 * What an empty folder looks like.
 *
 * Three cards from the catalogue, drained of colour and fanned out as if
 * dropped on a table: a shelf with nothing on it should still look like a
 * shelf for something. Grey, because they are not yours and the card must not
 * read as holding them, and tinted from the middle one's own palette, because
 * a grey rectangle is the thing this is here to avoid.
 *
 * Seeded off the folder id, so a folder keeps the same three until you file
 * something into it and they are replaced by the real cover.
 */

/** Rotation, horizontal offset and stacking, outermost first. */
const FAN = [
  { angle: -16, shift: -40, lift: 7, z: 1 },
  { angle: 14, shift: 40, lift: 5, z: 2 },
  { angle: -1, shift: 0, lift: 0, z: 3 },
] as const;

export function FolderFan({ seed }: { seed: string }) {
  const r = rng(`folder-fan:${seed}`);
  const picks = [];
  const taken = new Set<string>();
  // Sampling with rejection: three different pictures matters more here than
  // three uniformly drawn ones.
  for (let tries = 0; tries < 40 && picks.length < FAN.length; tries += 1) {
    const item = allCollectibles[r.int(0, allCollectibles.length - 1)];
    if (!item || taken.has(item.id)) continue;
    taken.add(item.id);
    picks.push(item);
  }

  const wash = picks[0]?.palette.stops ?? ['#1d2a24', '#0f1613'];

  const gradient = `linear-gradient(150deg, ${wash[0]}, ${wash[2] ?? wash[0]})`;

  return (
    // `isolate` keeps the fan's own stacking to itself. Without it the stacked
    // cards sit above the scrim and the folder's name, which are later
    // siblings with no z-index of their own.
    <div aria-hidden className="absolute inset-0 isolate overflow-hidden">
      <span className="absolute inset-0" style={{ background: gradient }} />
      <span className="absolute inset-0 bg-background/25" />

      {picks.map((item, i) => {
        const { angle, shift, lift, z } = FAN[i];
        return (
          <span
            key={item.id}
            className="absolute top-1/2 left-1/2 block w-[34%] overflow-hidden rounded-[0.55rem] shadow-[0_12px_28px_-12px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.07] transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]"
            style={{
              zIndex: z,
              aspectRatio: '3 / 4',
              transform: `translate(-50%, -50%) translate(${shift}%, ${-lift}%) rotate(${angle}deg)`,
            }}
          >
            <Image
              src={item.thumb}
              alt=""
              fill
              sizes="80px"
              // Softened, not hidden. At 2px these were three grey smudges and
              // the one thing they are here to say — that a folder is for cards
              // — stopped being legible.
              className="object-cover opacity-85 blur-[0.4px] grayscale-[0.85]"
            />
          </span>
        );
      })}

      {/* The gradient again, blended for colour only: the cards keep their
          light and shade and take the folder's hue, so the fan reads as one
          atmosphere rather than three photographs. */}
      <span className="absolute inset-0 z-10 mix-blend-color" style={{ background: gradient }} />
    </div>
  );
}
