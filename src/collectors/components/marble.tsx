import BoringAvatar from 'boring-avatars';
import { cn } from '@/lib/utils';
/**
 * The fallback face.
 *
 * Marble rather than initials or a silhouette: an account, a trader or a
 * collection with no artwork still needs to be *recognisable* at 22px in a tab
 * bar, and a generated marble is distinguishable at a glance where a grey
 * circle with a letter in it is not. Seeded by a stable string, so the same
 * person is the same swirl everywhere in the app.
 */

/** Drawn from the brand green and the deep tones the app is built on. */
export const PALETTE = ['#A1FF8B', '#34D399', '#109464', '#1B3A77', '#0C0D10'];

export function Avatar({
  seed,
  size = 40,
  className,
  variant = 'marble',
}: {
  seed: string;
  size?: number;
  className?: string;
  variant?: 'marble' | 'beam' | 'bauhaus';
}) {
  return (
    <span
      // boring-avatars renders an <svg role="img"> with no title, which reads
      // to a screen reader as an unlabelled image. The marble is decoration —
      // the name is always next to it — so it is hidden rather than described.
      aria-hidden
      className={cn('inline-flex shrink-0 overflow-hidden rounded-full', className)}
      style={{ width: size, height: size }}
    >
      <BoringAvatar name={seed} size={size} variant={variant} colors={PALETTE} square />
    </span>
  );
}
