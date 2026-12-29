'use client';

import { ChevronDown, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

import { cn } from '@/lib/utils';

/**
 * The horizontally swipable row of filter pills, each opening an anchored menu.
 *
 * Why pills and not a filter button: with eight collections, five rarity tiers
 * and a dozen trait names, a single "Filters" sheet is three scrolls deep and
 * tells you nothing about what is currently applied. A row of pills carries the
 * state on its face — which dimensions are narrowed and by how many — and a
 * clear-all appears on the left the moment anything is on, which is where the
 * references put it.
 */

export interface PillOption {
  value: string;
  label: string;
  /** Right-aligned detail: a count, a share, a price. */
  hint?: string;
  /** A swatch or thumbnail at the leading edge. */
  art?: React.ReactNode;
  /**
   * The accessible name, when the art carries part of the meaning. A row
   * reading "4.0% of the set" tells a screen reader nothing about which value
   * it is a share of.
   */
  aria?: string;
}

export interface PillSpec {
  id: string;
  label: string;
  icon?: LucideIcon;
  options: PillOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** Single-select pills (sort order) close on choose and never show a count. */
  mode?: 'multi' | 'single';
  /** Sheet copy, when the pill label alone is not enough. */
  description?: string;
}

export function FilterPills({
  pills,
  onClear,
  className,
  /** Rendered after the pills — a view toggle, say. */
  trailing,
}: {
  pills: PillSpec[];
  onClear?: () => void;
  className?: string;
  trailing?: React.ReactNode;
}) {
  const active = pills.filter((p) => p.mode !== 'single' && p.selected.length > 0);

  return (
    <>
      <div className={cn('no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-0.5', className)}>
        {active.length > 0 && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear all filters"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground"
          >
            <X className="size-4" />
          </button>
        ) : null}

        {pills.map((pill) => {
          const Icon = pill.icon;
          const count = pill.mode === 'single' ? 0 : pill.selected.length;
          const on = count > 0;
          const chosen = pill.mode === 'single' ? pill.options.find((o) => o.value === pill.selected[0])?.label : null;
          return (
            <DropdownMenu key={pill.id}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.82rem] font-medium transition-colors',
                    on ? 'bg-brand text-primary-foreground' : 'bg-surface text-foreground hover:bg-secondary',
                  )}
                >
                  {Icon ? <Icon className="size-3.5 opacity-80" /> : null}
                  <span className="whitespace-nowrap">
                    {chosen ?? pill.label}
                    {count > 0 ? ` (${count})` : ''}
                  </span>
                  <ChevronDown className="size-3.5 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64 max-w-[calc(100vw-20px)]" aria-label={pill.label}>
                {pill.description && <p className="px-3 py-2 text-xs text-muted-foreground">{pill.description}</p>}
                {pill.options.map((option) => {
                  const checked = pill.selected.includes(option.value);
                  return (
                    <DropdownMenuCheckboxItem
                      key={option.value}
                      checked={checked}
                      aria-label={option.aria}
                      className="min-h-11 rounded-xl pl-3 data-[state=checked]:bg-accent"
                      onSelect={(event) => {
                        if (pill.mode === 'single') return pill.onChange([option.value]);
                        event.preventDefault();
                        pill.onChange(
                          checked ? pill.selected.filter((v) => v !== option.value) : [...pill.selected, option.value],
                        );
                      }}
                    >
                      {option.art}
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{option.label}</span>
                        {option.hint && <span className="block text-xs text-muted-foreground">{option.hint}</span>}
                      </span>
                    </DropdownMenuCheckboxItem>
                  );
                })}
                {pill.mode !== 'single' && (
                  <DropdownMenuItem disabled={!count} onSelect={() => pill.onChange([])}>
                    <X /> Clear
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
        {trailing}
      </div>
    </>
  );
}
