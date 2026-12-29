'use client';

import type { LucideIcon } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { cn } from '@/lib/utils';

export interface OverflowAction {
  icon: LucideIcon;
  label: string;
  /** The line under the label, for anything whose effect is not obvious. */
  hint?: string;
  onSelect: () => void;
  tone?: 'default' | 'destructive';
}

/**
 * Everything that did not earn a place in the quick actions.
 *
 * A sheet rather than a dropdown, because on a phone the far corner is the
 * worst place to put a list you have to aim at, and this app already answers
 * every other menu the same way.
 */
export function OverflowSheet({
  open,
  onOpenChange,
  title = 'More',
  description,
  actions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  actions: OverflowAction[];
}) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex flex-col gap-1.5">
        {actions.map(({ icon: Icon, label, hint, onSelect, tone }) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              onOpenChange(false);
              // After this sheet has started closing, so the next one does not
              // fight it for the same corner of the screen.
              window.setTimeout(onSelect, 180);
            }}
            className={cn(
              // Hover mixes the sheet's own ink into the row rather than
              // stepping to the next named surface: `secondary` and `popover`
              // land within a shade of each other in the dark, which made a
              // hovered row look like a hole in the sheet.
              'flex min-h-14 items-center gap-3.5 rounded-2xl bg-surface py-2.5 pr-3.5 pl-[1.15rem] transition-colors hover:bg-[color-mix(in_oklab,var(--surface)_82%,var(--foreground))]',
              tone === 'destructive' && 'text-destructive',
            )}
          >
            <Icon className="size-[1.15rem] shrink-0" />
            {/* The label is centred in the row and the icon stays at its left
                edge, so a column of these reads as one list with one margin
                rather than six lines ragged against their own icons. */}
            <span className="min-w-0 flex-1 text-center">
              <span className="block overflow-hidden text-[0.95rem] font-semibold text-ellipsis whitespace-nowrap">
                {label}
              </span>
              {hint ? (
                <span className="block overflow-hidden text-[0.72rem] text-ellipsis whitespace-nowrap text-muted-foreground">
                  {hint}
                </span>
              ) : null}
            </span>
            {/* Balances the icon, so centred means centred in the row. */}
            <span aria-hidden className="w-[1.15rem] shrink-0" />
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
