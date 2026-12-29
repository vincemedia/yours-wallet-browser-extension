'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { ArrowDownLeft, ArrowUpRight, Flame, Hammer, Shuffle, ShoppingBag, Tag, Ticket } from 'lucide-react';
import { AssetMark } from '@/components/coins/asset-mark';
import { UnwrapSheet } from '@/components/collectible/unwrap-sheet';
import { WrapFace } from '@/components/send/gift-wrap';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import { formatBsv, formatToken, formatUsd, timeAgo } from '@/lib/format';
import { accountById } from '@/lib/data/accounts';
import type { ActivityEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One line of history, money or collectible.
 *
 * Collectible rows lead with the artwork and money rows with an icon, which is
 * the whole reason the two can share a feed: you can tell at a glance which
 * kind of thing happened without reading a word.
 *
 * Except where the thing has not been looked at yet. A pack that arrived
 * wrapped shows its wrapper here too — printing the artwork beside "waiting to
 * be opened" would be the feed spoiling the one surprise the wrapper exists to
 * keep — and the row opens it rather than opening the receipt.
 */

const META: Record<ActivityEntry['kind'], { icon: typeof Tag; label: string; tone: 'in' | 'out' | 'flat' }> = {
  mint: { icon: Hammer, label: 'Minted', tone: 'in' },
  buy: { icon: ShoppingBag, label: 'Bought', tone: 'out' },
  sell: { icon: Tag, label: 'Sold', tone: 'in' },
  'transfer-in': { icon: ArrowDownLeft, label: 'Received', tone: 'in' },
  'transfer-out': { icon: ArrowUpRight, label: 'Sent', tone: 'out' },
  offer: { icon: Tag, label: 'Offer', tone: 'flat' },
  listing: { icon: Tag, label: 'Listed', tone: 'flat' },
  redeem: { icon: Ticket, label: 'Redeemed', tone: 'flat' },
  burn: { icon: Flame, label: 'Burned', tone: 'out' },
  swap: { icon: Shuffle, label: 'Swapped blind', tone: 'in' },
  send: { icon: ArrowUpRight, label: 'Sent', tone: 'out' },
  receive: { icon: ArrowDownLeft, label: 'Received', tone: 'in' },
};

export function ActivityRow({ entry }: { entry: ActivityEntry }) {
  const meta = META[entry.kind];
  const Icon = meta.icon;
  const item = entry.collectibleId ? getCollectible(entry.collectibleId) : undefined;
  const parcels = useApp((s) => s.parcels);
  const [opening, setOpening] = useState(false);
  const sealed = Boolean(item && (parcels[entry.accountId] ?? []).includes(item.id));
  const collection = item ? getCollection(item.collection) : undefined;

  const asset = entry.assetId
    ? accountById.get(entry.accountId)?.assets.find((a) => a.id === entry.assetId)
    : undefined;

  const body = (
    <>
      {item && sealed ? (
        <span className="relative size-11 shrink-0">
          <WrapFace line="" />
        </span>
      ) : item ? (
        <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
          <Image src={item.thumb} alt="" fill sizes="44px" className="object-cover" />
          <span className="absolute right-0 bottom-0 flex size-4 items-center justify-center rounded-tl-md bg-background/85">
            <Icon className="size-2.5" />
          </span>
        </span>
      ) : (
        // Money leads with the coin, not with the verb: which asset moved is
        // the thing you are scanning the list for, and whether it came or went
        // is already in the sign on the right. The verb rides the corner, the
        // same place a collectible's does.
        <span className="relative size-11 shrink-0">
          {asset ? (
            <AssetMark asset={asset} size={44} />
          ) : (
            <span className="block size-11 rounded-full" style={{ background: '#34D39922' }} />
          )}
          {/* Opaque, because the badge sits on a gold coin as often as on a
              dark disc and a tinted wash reads as a smudge on the bright one. */}
          <span className="absolute -right-0.5 -bottom-0.5 flex size-[1.15rem] items-center justify-center rounded-full bg-surface-raised ring-2 ring-surface">
            <Icon className="size-2.5" style={{ color: asset?.color ?? 'var(--brand-emerald)' }} />
          </span>
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] leading-tight font-semibold">
          {sealed ? 'A pack, unopened' : item ? item.shortName : `${meta.label} ${asset?.ticker ?? ''}`}
        </span>
        <span className="block overflow-hidden text-[0.72rem] text-ellipsis whitespace-nowrap text-muted-foreground">
          {sealed ? (
            <span className="font-semibold text-brand-ink">
              Tap to tear it open
              {entry.counterparty ? ` · from ${entry.counterparty}` : ''}
            </span>
          ) : (
            <>
              {item ? `${meta.label} · ${collection?.name}` : entry.counterparty}
              {entry.counterparty && item ? ` · ${entry.counterparty}` : ''}
            </>
          )}
        </span>
        {/* The line somebody wrote on it. One row, cut where it runs out:
            a feed is a list of what happened, and a paragraph in it is a
            paragraph everything underneath has to move for. */}
        {entry.message ? (
          <span className="mt-0.5 block overflow-hidden text-[0.72rem] text-ellipsis whitespace-nowrap text-foreground/75 italic">
            &ldquo;{entry.message}&rdquo;
          </span>
        ) : null}
      </span>

      <span className="shrink-0 text-right">
        {entry.amount != null ? (
          <span
            className={cn(
              'block text-[0.88rem] leading-none font-bold tabular-nums',
              meta.tone === 'in' && 'text-positive',
            )}
          >
            {meta.tone === 'out' ? '−' : meta.tone === 'in' ? '+' : ''}
            {asset && asset.id !== 'bsv'
              ? `${formatToken(entry.amount, asset.decimals)} ${asset.ticker}`
              : `${formatBsv(entry.amount)} BSV`}
          </span>
        ) : null}
        <span className="mt-0.5 block text-[0.68rem] text-muted-foreground tabular-nums">
          {entry.usd != null ? `${formatUsd(entry.usd)} · ` : ''}
          {timeAgo(entry.at)}
        </span>
      </span>
    </>
  );

  // A sealed pack is the one row that is not history yet: there is nothing to
  // read about it and one thing to do with it.
  if (item && sealed) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpening(true)}
          className="flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 text-left ring-1 ring-[var(--brand-mint)]/35 transition-colors hover:bg-secondary"
        >
          {body}
        </button>
        <UnwrapSheet item={item} open={opening} onOpenChange={setOpening} />
      </>
    );
  }

  // Every other row opens the event, not the thing the event was about. A
  // history is a list of things that happened, and tapping one should show you
  // what happened — the card is one tap further in, from a screen that has
  // room to say which card it was.
  return (
    <Link
      href={`/activity/${encodeURIComponent(entry.id)}`}
      className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
    >
      {body}
    </Link>
  );
}
