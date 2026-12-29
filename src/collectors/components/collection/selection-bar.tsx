'use client';

import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface BulkAction {
  icon: LucideIcon;
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'destructive';
  disabled?: boolean;
}

/**
 * What you can do with a handful of collectibles at once.
 *
 * It rises above the tab bar rather than replacing the header, because the
 * count has to stay in view while you keep picking, and a toolbar at the top
 * of a grid you are scrolling is a toolbar you lose.
 *
 * Nothing here is destructive without saying so, and Done is always the widest
 * target: the most common way out of a selection is to abandon it.
 */
export function SelectionBar({
  count,
  total,
  actions,
  onSelectAll,
  onDone,
}: {
  count: number;
  /** How many could be picked, for the select-all toggle. */
  total: number;
  actions: BulkAction[];
  onSelectAll: () => void;
  onDone: () => void;
}) {
  const all = count > 0 && count === total;

  return (
    <motion.div
      initial={{ y: 28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 28, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto w-full max-w-[28rem] px-4"
    >
      <div className="flex flex-col gap-2 rounded-[1.5rem] bg-surface-raised/95 p-2.5 shadow-[0_22px_60px_-28px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <div className="flex items-center gap-2 px-1.5">
          <p className="min-w-0 flex-1 text-[0.85rem] font-semibold tabular-nums">
            {count === 0 ? 'Pick some collectibles' : `${count} selected`}
          </p>
          <button
            type="button"
            onClick={onSelectAll}
            className="shrink-0 text-[0.78rem] font-semibold text-brand-ink underline-offset-2 hover:underline"
          >
            {all ? 'Select none' : 'Select all'}
          </button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Done selecting"
            className="size-8 shrink-0 rounded-full"
            onClick={onDone}
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex items-stretch gap-2">
          {actions.map(({ icon: Icon, label, onSelect, tone, disabled }) => (
            <button
              key={label}
              type="button"
              onClick={onSelect}
              disabled={disabled || count === 0}
              className={cn(
                'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-surface px-2 text-center transition-colors',
                'disabled:opacity-40',
                tone === 'destructive' ? 'text-destructive' : 'hover:bg-secondary',
              )}
            >
              <Icon className="size-[1.05rem]" />
              <span className="text-[0.68rem] leading-none font-semibold text-balance">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
