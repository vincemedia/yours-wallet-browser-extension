import { Bitcoin, Boxes, Laugh, Layers, Shapes, Ticket, UserRound, Wrench, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The disc at the leading edge of a category.
 *
 * Same argument as the rarity dot: a column of words all look the same from a
 * distance, and a filter sheet is read by scanning rather than by reading. A
 * mark per category gives each row something to find it by — and because the
 * categories are a closed set written by us, every one of them can have a real
 * one rather than an initial in a circle.
 *
 * Colour is held well back. These are labels, not tiers: nothing here outranks
 * anything else, so none of them get the brand green and none get a gradient.
 */
const MARKS: Record<string, { icon: LucideIcon; tint: string }> = {
  memes: { icon: Laugh, tint: '#F472B6' },
  'trading cards': { icon: Layers, tint: '#60A5FA' },
  'post-bitcoin art': { icon: Bitcoin, tint: '#E0A52E' },
  'profile pictures': { icon: UserRound, tint: '#A855F7' },
  generative: { icon: Shapes, tint: '#22D3EE' },
  '3d': { icon: Boxes, tint: '#34D399' },
  passes: { icon: Ticket, tint: '#FB923C' },
  consumables: { icon: Wrench, tint: '#94A3B8' },
  utility: { icon: Wrench, tint: '#94A3B8' },
  collectibles: { icon: Layers, tint: '#CBD5E1' },
};

export function CategoryMark({ category, className }: { category: string; className?: string }) {
  const mark = MARKS[category.trim().toLowerCase()] ?? {
    icon: Layers,
    tint: '#94A3B8',
  };
  const Icon = mark.icon;
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}
      style={{ background: `${mark.tint}1f`, color: mark.tint }}
    >
      <Icon className="size-[1.05rem]" strokeWidth={2.2} />
    </span>
  );
}
