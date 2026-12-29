'use client';
import { DemoExternal } from '@/components/demo-external';

import { useRouter } from '@/navigation';
import { ArrowUpRight, Check, Gift } from 'lucide-react';
import { AssetMark } from '@/components/coins/asset-mark';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { ASSET_NOTES } from '@/lib/data/asset-notes';
import { formatPercent, formatToken, formatUsd } from '@/lib/format';
import type { Asset } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What this thing in your wallet is.
 *
 * The same move the collection name makes on a collectible: the title of the
 * screen is where somebody looks to find out what they are looking at, so it
 * is a button, and what it opens says what the thing is rather than what it is
 * worth. The number is on the screen already.
 *
 * It switches as well as explains. A balance screen you reached from a list is
 * a balance screen you will want to leave for the next one in that list, and
 * making somebody go back out to do that is making them go back out to do the
 * only thing they came for.
 */
export function AssetAbout({
  asset,
  assets,
  open,
  onOpenChange,
}: {
  asset: Asset;
  /** Everything else in this deck, for switching. */
  assets: Asset[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const note = ASSET_NOTES[asset.id];

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={asset.name} description={note?.kind ?? asset.ticker}>
      <div className="flex flex-col gap-5 px-4 pb-6">
        {/* The mark at size, with the one number that is not on the screen
            behind: what the holding is worth. */}
        <div className="flex items-center gap-3.5 rounded-[1.4rem] bg-surface p-4">
          <AssetMark asset={asset} size={48} />
          <div className="min-w-0 flex-1">
            <p className="text-[1.05rem] leading-tight font-bold tabular-nums">
              {formatToken(asset.balance, asset.decimals)}{' '}
              <span className="text-[0.82rem] font-semibold text-muted-foreground">{asset.ticker}</span>
            </p>
            <p className="text-[0.78rem] text-muted-foreground tabular-nums">
              {formatUsd(asset.balance * asset.price)}
              {asset.change24h !== 0 ? (
                <span
                  className={cn('ml-1.5 font-semibold', asset.change24h >= 0 ? 'text-positive' : 'text-destructive')}
                >
                  {formatPercent(asset.change24h)}
                </span>
              ) : (
                <span className="ml-1.5 text-muted-foreground">Stable</span>
              )}
            </p>
          </div>
        </div>

        {/* What it is good for, before what it is worth. Somebody holding a
            community token is holding it for the thing it does; the market cap
            is context for that rather than the headline. */}
        {note?.perk ? (
          <div className="flex flex-col gap-3 rounded-[1.4rem] bg-[var(--brand-mint)]/10 p-4 ring-1 ring-[var(--brand-mint)]/20">
            <p className="flex items-start gap-2.5 text-[0.88rem] leading-snug text-pretty">
              <Gift className="mt-0.5 size-4 shrink-0 text-brand-ink" />
              {note.perk.body}
            </p>
            <DemoExternal
              href={note.perk.href}
              className="flex items-center gap-1 self-start text-[0.8rem] font-semibold text-brand-ink underline-offset-4 hover:underline"
            >
              {note.perk.label}
              <ArrowUpRight className="size-3.5" />
            </DemoExternal>
          </div>
        ) : null}

        {note?.stats ? (
          <section className="flex flex-col gap-2">
            <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              On the market
            </h3>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.4rem] bg-border">
              {note.stats.map((stat) => (
                <div key={stat.label} className="bg-surface p-3.5">
                  <dt className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">
                    {stat.label}
                  </dt>
                  <dd className="mt-0.5 text-[0.95rem] font-bold tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {note ? (
          <div className="flex flex-col gap-4 text-[0.86rem] leading-relaxed">
            <section>
              <h3 className="font-bold">What it is</h3>
              <p className="mt-1 text-pretty text-muted-foreground">{note.what}</p>
            </section>
            <section>
              <h3 className="font-bold">Who stands behind it</h3>
              <p className="mt-1 text-pretty text-muted-foreground">{note.issuer}</p>
            </section>
            <section>
              <h3 className="font-bold">Worth knowing</h3>
              <p className="mt-1 text-pretty text-muted-foreground">{note.caution}</p>
            </section>
          </div>
        ) : null}

        {assets.length > 1 ? (
          <section className="flex flex-col gap-2">
            <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Everything in this deck
            </h3>
            <ul className="divide-y divide-border overflow-hidden rounded-[1.4rem] bg-surface">
              {assets.map((other) => {
                const here = other.id === asset.id;
                return (
                  <li key={other.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        if (!here) router.replace(`/coins/${other.id}`);
                      }}
                      className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-secondary"
                    >
                      <AssetMark asset={other} size={34} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.88rem] font-semibold">{other.name}</span>
                        <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                          {formatToken(other.balance, other.decimals)} {other.ticker}
                        </span>
                      </span>
                      <span className="shrink-0 text-[0.82rem] font-semibold tabular-nums">
                        {formatUsd(other.balance * other.price)}
                      </span>
                      {here ? <Check className="size-4 shrink-0 text-brand-ink" strokeWidth={3} /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </BottomSheet>
  );
}
