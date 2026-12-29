'use client';

import Link from '@/link';
import { AssetMark } from '@/components/coins/asset-mark';
import { formatBsv, formatPercent, formatToken, formatUsd } from '@/lib/format';
import type { Asset } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * A holding.
 *
 * The two assets that are money wear their own mark; the tokens get a tinted
 * disc with two letters in it, which is lighter than four logo files and more
 * consistent than a mix of official marks at different optical weights.
 */
export function AssetRow({ asset }: { asset: Asset }) {
  const value = asset.balance * asset.price;

  return (
    <Link
      href={`/coins/${asset.id}`}
      className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
    >
      <AssetMark asset={asset} size={44} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.92rem] leading-tight font-semibold">{asset.name}</span>
        <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
          {asset.kind === 'bsv' ? formatBsv(asset.balance) : formatToken(asset.balance, asset.decimals)} {asset.ticker}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[0.92rem] leading-none font-bold tabular-nums">{formatUsd(value)}</span>
        {asset.change24h !== 0 ? (
          <span
            className={cn(
              'mt-0.5 block text-[0.7rem] font-semibold tabular-nums',
              asset.change24h >= 0 ? 'text-positive' : 'text-destructive',
            )}
          >
            {formatPercent(asset.change24h)}
          </span>
        ) : (
          <span className="mt-0.5 block text-[0.7rem] text-muted-foreground">Stable</span>
        )}
      </span>
    </Link>
  );
}
