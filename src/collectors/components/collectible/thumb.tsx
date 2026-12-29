import Image from '@/image';
import { cn } from '@/lib/utils';

/**
 * A collectible at thumbnail size, cropped only when cropping is honest.
 *
 * A square picture in a square box can be covered and rounded: the artwork
 * reaches every corner, so the corners are the artwork's. A trading card in
 * the same box cannot. Covered, it loses its name and its stats to the crop;
 * contained, it sits in the middle with bars either side — and then the
 * rounding is rounding off the bars, which is a rounded rectangle drawn around
 * a picture that has its own shape.
 *
 * So: square sources fill and round, everything else is shown whole and
 * square-cornered, and the box stays the same size either way so a row never
 * steps.
 */
/**
 * Square enough to be treated as square.
 *
 * A hair of tolerance: a 1024×1023 render is a square as far as anybody
 * looking at it is concerned. Exported because the call sites that decide
 * whether to hang a shadow or a ring on a picture need the same answer this
 * component uses, and three copies of `0.04` is three chances to disagree.
 */
export function squareArt({ width, height }: { width: number; height: number }): boolean {
  return Math.abs(width / height - 1) < 0.04;
}

export function Thumb({
  src,
  width,
  height,
  alt = '',
  sizes,
  className,
  radius = 'rounded-lg',
  style,
}: {
  src: string;
  width: number;
  height: number;
  alt?: string;
  sizes?: string;
  /** The box. Give it a size; it is a flex centre either way. */
  className?: string;
  /** Applied only where the artwork actually reaches the corners. */
  radius?: string;
  /** For a stack, where the only thing left to say is which is in front. */
  style?: React.CSSProperties;
}) {
  const square = squareArt({ width, height });

  return (
    <span
      style={style}
      className={cn('relative flex shrink-0 items-center justify-center overflow-hidden', square && radius, className)}
    >
      {square ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      ) : (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          className="max-h-full w-auto max-w-full object-contain"
        />
      )}
    </span>
  );
}
