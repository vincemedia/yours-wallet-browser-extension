'use client';

import { usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * The money breakdown every trading sheet shares.
 *
 * One component rather than three near-identical lists, because the one thing a
 * marketplace cannot afford is quoting a different total in two places.
 */
export function MoneyRows({
  rows,
  total,
  className,
}: {
  rows: {
    label: string;
    value: number;
    hint?: string;
    muted?: boolean;
    /** Overrides the figure — for amounts better said than shown. */
    display?: string;
  }[];
  total: { label: string; value: number; tone?: 'spend' | 'receive' };
  className?: string;
}) {
  return (
    <dl className={cn('flex flex-col gap-1.5 rounded-2xl bg-surface p-3.5 text-[0.85rem]', className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3">
          <dt className={cn('text-muted-foreground', row.muted && 'opacity-70')}>
            {row.label}
            {row.hint ? <span className="ml-1.5 text-[0.72rem] opacity-70">{row.hint}</span> : null}
          </dt>
          <dd className="font-medium tabular-nums">
            {row.display ?? (row.value === 0 ? 'None' : `${row.value < 0 ? '−' : ''}${formatBsv(Math.abs(row.value))}`)}
          </dd>
        </div>
      ))}

      <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-2.5">
        <dt className="text-[0.92rem] font-semibold">{total.label}</dt>
        <dd className="text-right">
          <span
            className={cn(
              'block text-[1.1rem] leading-none font-bold tabular-nums',
              total.tone === 'receive' && 'text-positive',
            )}
          >
            {formatBsv(total.value)} BSV
          </span>
          <span className="text-[0.72rem] text-muted-foreground tabular-nums">{formatUsd(usd(total.value))}</span>
        </dd>
      </div>
    </dl>
  );
}

/**
 * How a price sits against something, said in words rather than a ratio.
 *
 * The reference is a prop because the right one depends on what is being
 * priced. A set's floor only means anything for the cheapest thing in the set:
 * hold it up against the rarest item in a tiered collection and it reports
 * "1279% over floor", which is arithmetically true and tells a seller nothing.
 * For a single item the useful mark is that item's own estimate.
 */
export function VsMark({ price, reference, label = 'estimate' }: { price: number; reference: number; label?: string }) {
  const gap = price / reference - 1;
  if (Math.abs(gap) < 0.015) {
    return <span className="font-semibold text-brand-ink">At {label}</span>;
  }
  return (
    <span className={cn('font-semibold tabular-nums', gap < 0 && 'text-positive')}>
      {formatPercent(Math.abs(gap), { sign: false })} {gap > 0 ? 'over' : 'under'} {label}
    </span>
  );
}
