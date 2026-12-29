'use client';

import Link from '@/link';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface QuickAction {
  icon: LucideIcon;
  /** The accessible name. There is no visible one: these are icons. */
  label: string;
  onSelect?: () => void;
  href?: string;
  disabled?: boolean;
}

/**
 * The row of things you can do with the collectible in front of you.
 *
 * Icons only. The row is the same on every card, so it is learned once and
 * then recognised by shape, and five labelled buttons would push the artwork
 * off the screen to say a second time what the icon already said.
 *
 * The first is what the screen is for, and it wears the brand and takes the
 * extra width. The rest are the same size as each other, because a quick
 * action harder to hit than its neighbour is not quick.
 */
export function QuickActions({
  primary,
  rest,
  className,
}: {
  primary: QuickAction;
  rest: QuickAction[];
  className?: string;
}) {
  return (
    <div className={cn('flex items-stretch gap-2', className)}>
      <ActionButton action={primary} brand />
      {rest.map((action) => (
        <ActionButton key={action.label} action={action} />
      ))}
    </div>
  );
}

function ActionButton({ action, brand = false }: { action: QuickAction; brand?: boolean }) {
  const { icon: Icon, label, href, onSelect, disabled } = action;
  const shape = cn('h-13 min-w-0 flex-1 rounded-2xl', brand && 'flex-[1.7]');

  if (href && !disabled) {
    return (
      <Button
        variant="secondary"
        size="icon-xl"
        className={cn(shape, 'bg-[var(--tint-surface)]')}
        aria-label={label}
        asChild
      >
        <Link href={href}>
          <Icon className="size-[1.15rem]" />
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant={brand ? 'brand' : 'secondary'}
      size="icon-xl"
      className={cn(shape, !brand && 'bg-[var(--tint-surface)]')}
      aria-label={label}
      disabled={disabled}
      onClick={onSelect}
    >
      <Icon className={brand ? 'size-5' : 'size-[1.15rem]'} />
    </Button>
  );
}
