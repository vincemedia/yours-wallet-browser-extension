'use client';

import { Check } from 'lucide-react';
import { AssetMark } from '@/components/coins/asset-mark';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { formatToken, formatUsd } from '@/lib/format';
import type { Asset } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Which coin is leaving.
 *
 * A row of ticker pills works for three and stops working for ten — the row
 * scrolls sideways, the one you want is off the end, and what you are actually
 * choosing by is the balance rather than the four letters. A list has room for
 * both, and the sheet scrolls the way everything else in this app does.
 */
export function AssetSheet({
  open,
  onOpenChange,
  assets,
  chosenId,
  onChoose,
  title = 'Send which coin',
  description = 'Everything this deck holds.',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assets: Asset[];
  chosenId: string;
  onChoose: (id: string) => void;
  title?: string;
  description?: string;
}) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <ul className="flex flex-col gap-1.5">
        {assets.map((asset) => {
          const picked = asset.id === chosenId;
          return (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => {
                  onChoose(asset.id);
                  onOpenChange(false);
                }}
                aria-pressed={picked}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left transition-colors',
                  picked ? 'bg-accent' : 'bg-surface hover:bg-secondary',
                )}
              >
                <AssetMark asset={asset} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.92rem] leading-tight font-semibold">{asset.name}</span>
                  <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
                    {formatToken(asset.balance, asset.decimals)} {asset.ticker}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[0.86rem] font-bold tabular-nums">
                  {formatUsd(asset.balance * asset.price)}
                </span>
                <span
                  className={cn(
                    // The row hovers to the same grey the empty well is, so
                    // without this the tick target disappears under the cursor.
                    'flex size-6 shrink-0 items-center justify-center rounded-full transition-colors',
                    picked ? 'bg-brand text-primary-foreground' : 'bg-secondary group-hover:bg-background',
                  )}
                >
                  {picked ? <Check className="size-3.5" /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}
