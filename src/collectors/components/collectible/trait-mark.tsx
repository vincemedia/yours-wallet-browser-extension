import {
  BadgeCheck,
  Circle,
  Crown,
  Diamond,
  Droplet,
  Feather,
  Flame,
  Gem,
  Hexagon,
  Leaf,
  Medal,
  Moon,
  Mountain,
  Orbit,
  Shield,
  Skull,
  Snowflake,
  Sparkle,
  Sparkles,
  Stamp,
  Star,
  Sun,
  Swords,
  Ticket,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The disc at the leading edge of a trait.
 *
 * A list of traits is a list of words, and words in a column all look the same
 * from a distance. A mark gives each row something to find it by: the number
 * for a stat, the element's own colour and sign, the tier's colour for rarity.
 *
 * Only traits the app actually understands get one. A mark invented for
 * "Evolutions" would be decoration pretending to be information.
 */

/** Rarity tiers, lowest first. Gradients are reserved for the top of a ladder. */
const RARITY: Record<string, string> = {
  common: '#9CA3AF',
  normal: '#9CA3AF',
  uncommon: '#60A5FA',
  rare: '#34D399',
  'super rare': '#22D3EE',
  epic: '#A855F7',
  legendary: '#E0A52E',
  gold: '#E0A52E',
  // Twetch puts Exotic above Legendary; a teal keeps it off the gold ladder.
  exotic: 'linear-gradient(135deg, #14B8A6 0%, #22D3EE 100%)',
  platinum: '#CBD5E1',
  counterfeit: '#F472B6',
  // Not rungs on the ladder — a pass is a different kind of thing that happens
  // to have a rarity. Muted on purpose, so they sit below the tiers in a list
  // rather than competing with them.
  ticket: '#FB923C',
  credential: '#64748B',
  award: '#E0A52E',
  mythic: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)',
  mythical: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)',
  diamond: 'linear-gradient(135deg, #A5F3FC 0%, #C7D2FE 55%, #F5D0FE 100%)',
};

export function rarityPaint(label: string): string | null {
  return RARITY[label.trim().toLowerCase()] ?? null;
}

/**
 * A ladder of shapes, so a tier is legible before the colour is.
 *
 * Colour alone asks you to remember that cyan outranks green, which nobody
 * does. A crown outranking a gem outranking a circle is a thing you can read
 * at a glance and across a colour-blindness.
 */
const RARITY_ICON: Record<string, LucideIcon> = {
  common: Circle,
  normal: Circle,
  uncommon: Shield,
  rare: Gem,
  'super rare': Sparkle,
  epic: Sparkles,
  legendary: Crown,
  gold: Crown,
  exotic: Feather,
  platinum: Shield,
  counterfeit: Stamp,
  ticket: Ticket,
  credential: BadgeCheck,
  award: Medal,
  mythic: Star,
  mythical: Star,
  diamond: Diamond,
};

/**
 * One colour off a tier's paint, for things that cannot carry a gradient.
 *
 * A lucide icon strokes in `currentColor`, and `currentColor` is not a
 * gradient. The first stop of a two-stop ramp is the colour the eye reads the
 * ring as anyway.
 */
export function rarityInk(label: string): string | null {
  const paint = rarityPaint(label);
  if (!paint) return null;
  return paint.startsWith('linear-gradient') ? (paint.match(/#[0-9a-f]{3,8}/i)?.[0] ?? null) : paint;
}

/**
 * A ring rather than a disc, so the colour reads as a tier the way a framed
 * avatar does, and so a pale tier is still visible on a pale sheet.
 */
export function RarityDot({ label, className }: { label: string; className?: string }) {
  const paint = rarityPaint(label);
  if (!paint) return null;
  const Icon = RARITY_ICON[label.trim().toLowerCase()] ?? Circle;
  const ink = rarityInk(label);
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}
      style={{ background: paint, padding: 3 }}
    >
      <span
        className="grid size-full place-items-center rounded-full bg-background"
        style={{ color: ink ?? undefined }}
      >
        <Icon className="size-[0.95rem]" strokeWidth={2.4} />
      </span>
    </span>
  );
}

/** Elements carry their own colour everywhere they appear in a card game. */
const ELEMENTS: Record<string, { icon: LucideIcon; paint: string; ink: string }> = {
  fire: { icon: Flame, paint: '#F97316', ink: '#1A0F05' },
  water: { icon: Droplet, paint: '#3B82F6', ink: '#FFFFFF' },
  earth: { icon: Mountain, paint: '#A16207', ink: '#FFFFFF' },
  air: { icon: Wind, paint: '#94A3B8', ink: '#1A1D1C' },
  ice: { icon: Snowflake, paint: '#67E8F9', ink: '#06313A' },
  lightning: { icon: Zap, paint: '#F59E0B', ink: '#1A1205' },
  light: { icon: Sun, paint: '#F1F5F9', ink: '#44403C' },
  dark: { icon: Moon, paint: '#4C1D95', ink: '#FFFFFF' },
  death: { icon: Skull, paint: '#7E22CE', ink: '#FFFFFF' },
  nature: { icon: Leaf, paint: '#4ADE80', ink: '#07210F' },
  cosmic: { icon: Orbit, paint: '#4F46E5', ink: '#FFFFFF' },
  normal: { icon: Hexagon, paint: '#9CA3AF', ink: '#1A1D1C' },
};

/**
 * Unmapped elements still get a disc.
 *
 * A set is free to invent an element the app has never heard of, and the row
 * that answers with nothing where every other row has a mark is the one that
 * looks broken. The sign is generic; the fact that this is an element is not.
 */
const UNKNOWN_ELEMENT = { icon: Hexagon, paint: '#64748B', ink: '#FFFFFF' };

export function ElementDot({ value, className }: { value: string; className?: string }) {
  const element = ELEMENTS[value.trim().toLowerCase()] ?? UNKNOWN_ELEMENT;
  const Icon = element.icon;
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}
      style={{ background: element.paint, color: element.ink }}
    >
      <Icon className="size-[1.05rem]" />
    </span>
  );
}

/**
 * What a champion can do, as opposed to what it is made of.
 *
 * Abilities are the one trait whose value is a sentence — "Rush | Afterlife
 * (1)" — and a row of sentences with nothing at the leading edge is the row
 * that looks broken next to the ones that have a disc.
 */
export function AbilityDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground', className)}
    >
      <Swords className="size-[1.05rem]" />
    </span>
  );
}

/** Traits whose value is the number a player reads off the card. */
const STATS = new Set(['attack', 'health', 'mana cost', 'mana', 'defence', 'defense', 'speed']);

export function StatDot({ value, className }: { value: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[0.95rem] font-bold text-foreground tabular-nums',
        className,
      )}
    >
      {value}
    </span>
  );
}

/** True when the mark itself shows the value, so the row need not repeat it. */
export function markCarriesValue(name: string, value: string): boolean {
  const key = name.trim().toLowerCase();
  return STATS.has(key) && /^\d{1,3}$/.test(value.trim());
}

/** The right mark for a trait, or nothing when the app has no opinion. */
export function TraitMark({ name, value, className }: { name: string; value: string; className?: string }) {
  const key = name.trim().toLowerCase();
  if (key === 'rarity' || key === 'rareness') {
    return <RarityDot label={value} className={className} />;
  }
  if (key === 'element') return <ElementDot value={value} className={className} />;
  if (key === 'ability' || key === 'abilities') {
    return <AbilityDot className={className} />;
  }
  if (STATS.has(key) && /^\d{1,3}$/.test(value.trim())) {
    return <StatDot value={value.trim()} className={className} />;
  }
  return null;
}
