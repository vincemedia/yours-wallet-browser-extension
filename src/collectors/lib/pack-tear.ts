import { rng } from '@/lib/rng';

/**
 * Where a pack comes apart.
 *
 * One line, read in two directions: `STRIP` is the piece that comes off the
 * top and `TORN` is what is left in your hand, so the two halves always meet.
 * Built from one list of points rather than written out twice, because two
 * polygons that are supposed to be the same line are two chances for them not
 * to be.
 *
 * Shallow on purpose. Foil tears in a wobble, not a zigzag — a saw-tooth reads
 * as a graphic of a tear rather than a tear, and at 44px it reads as a mistake.
 */
const foil = rng('foil-edge');
const EDGE = Array.from(
  { length: 81 },
  (_, i) => [i * 1.25, Number((11.2 + Math.sin(i / 6) * 0.35 + foil.range(-0.42, 0.42)).toFixed(2))] as const,
);

const along = (points: typeof EDGE) => points.map(([x, y]) => `${x}% ${y}%`).join(', ');

/** What is left in your hand: the tear, then down and around the bottom. */
export const TORN = `polygon(${along(EDGE)}, 100% 100%, 0 100%)`;

/** The piece that comes off: along the top, then back down the same tear. */
export const STRIP = `polygon(0 0, 100% 0, ${along([...EDGE].reverse())})`;

/**
 * Where a revealed picture settles.
 *
 * A pack is a tall rectangle and most of what comes out of one is not, so a
 * card that has left the wrapper stops being the shape of the gap it was in
 * and takes its own proportions, fitted inside whatever box the reveal has
 * to play in. One definition, because a pack opening in a sheet and a pack
 * opening in the swap machine are the same event at two sizes.
 */
export function fitArt(art: { width: number; height: number }, box: { width: number; height: number }) {
  const fit = Math.min(box.width / art.width, box.height / art.height);
  return {
    width: Math.round(art.width * fit),
    height: Math.round(art.height * fit),
  };
}
