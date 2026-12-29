'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { notFound } from '@/navigation';
import { toast } from 'sonner';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Flame,
  Hammer,
  Shuffle,
  ShoppingBag,
  Tag,
  Ticket,
} from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { AssetMark } from '@/components/coins/asset-mark';
import { Screen } from '@/components/shell/screen';
import { Tint, TintWash } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { explorerBlock, explorerTx } from '@/lib/explorer';
import { accountById } from '@/lib/data/accounts';
import { confirmationsSince } from '@/lib/data/activity';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { NETWORK_FEE } from '@/lib/data/fees';
import { personaFor } from '@/lib/data/personas';
import { handleOf } from '@/lib/data/personas';
import { formatBsv, formatDate, formatToken, formatUsd, timeAgo } from '@/lib/format';
import { rng } from '@/lib/rng';
import { useEntry } from '@/lib/use-entry';
import type { ActivityEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One transaction, in full.
 *
 * A feed row is a sentence; this is the paragraph. Every row in the app used to
 * be a dead end if it moved money rather than a card, which meant half a
 * collector's history could be read but never opened — and "what exactly was
 * that −0.97 BSV last Tuesday" is the question a wallet exists to answer.
 *
 * Everything on chain here is fabricated and seeded on the event's own id, so a
 * transaction has the same hash and the same block every time you come back to
 * it. A receipt that changes when you reload is not a receipt.
 */

const META: Record<
  ActivityEntry['kind'],
  { icon: typeof Tag; label: string; tone: 'in' | 'out' | 'flat'; story: string }
> = {
  mint: { icon: Hammer, label: 'Minted', tone: 'in', story: 'Inscribed to this deck' },
  buy: { icon: ShoppingBag, label: 'Bought', tone: 'out', story: 'Bought from' },
  sell: { icon: Tag, label: 'Sold', tone: 'in', story: 'Sold to' },
  'transfer-in': {
    icon: ArrowDownLeft,
    label: 'Received',
    tone: 'in',
    story: 'Sent to you by',
  },
  'transfer-out': {
    icon: ArrowUpRight,
    label: 'Sent',
    tone: 'out',
    story: 'Sent to',
  },
  offer: { icon: Tag, label: 'Offer', tone: 'flat', story: 'Offered by' },
  listing: { icon: Tag, label: 'Listed', tone: 'flat', story: 'Listed by' },
  redeem: { icon: Ticket, label: 'Redeemed', tone: 'flat', story: 'Redeemed at' },
  burn: { icon: Flame, label: 'Burned', tone: 'out', story: 'Destroyed by' },
  swap: { icon: Shuffle, label: 'Swapped blind', tone: 'in', story: 'Swapped into' },
  send: { icon: ArrowUpRight, label: 'Sent', tone: 'out', story: 'Sent to' },
  receive: { icon: ArrowDownLeft, label: 'Received', tone: 'in', story: 'Received from' },
};

export default function TransactionPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const entry = useEntry(decodeURIComponent(id));

  if (!entry) notFound();

  const meta = META[entry.kind];
  const Icon = meta.icon;
  const item = entry.collectibleId ? getCollectible(entry.collectibleId) : undefined;
  const collection = item ? getCollection(item.collection) : undefined;
  const account = accountById.get(entry.accountId);
  const asset = entry.assetId ? account?.assets.find((a) => a.id === entry.assetId) : undefined;

  // The chain's half of the story. Seeded on the event so it never moves.
  const r = rng(`tx:${entry.id}`);
  const txid = Array.from({ length: 64 }, () => '0123456789abcdef'[r.int(0, 15)]).join('');
  const height = 886_000 + r.int(0, 9_400);
  const confirmations = confirmationsSince(entry.at);
  const counterHandle = entry.counterparty ? handleOf(entry.counterparty) : undefined;
  const counterparty = counterHandle ? personaFor(counterHandle) : undefined;

  const sign = meta.tone === 'out' ? '−' : meta.tone === 'in' ? '+' : '';
  const denomination =
    asset && asset.id !== 'bsv'
      ? `${formatToken(entry.amount ?? 0, asset.decimals)} ${asset.ticker}`
      : `${formatBsv(entry.amount ?? 0)} BSV`;

  function copy(text: string, said: string) {
    void navigator.clipboard?.writeText(text);
    toast.success(said);
  }

  // A money transaction takes its colour from the asset that moved: gold for
  // BSV, silver for Freedom Dollars. A card takes it from the card. Both beat
  // the brand green, which says nothing about what you are looking at.
  const stops = item?.palette.stops ?? (asset ? [asset.color, asset.color, asset.color] : undefined);

  return (
    <Tint stops={stops} intensity={0.9}>
      <div className="relative min-h-dvh bg-[var(--tint-bg)] text-[var(--tint-foreground)]">
        <TintWash height="52vh" />
        <Screen
          back={item ? `/collection/${item.collection}` : '/coins'}
          close
          title={meta.label}
          eyebrow={account?.name ?? 'Market'}
        >
          <div className="flex flex-col gap-5 px-4 pt-2 pb-4">
            <section className="flex flex-col items-center text-center">
              {item ? (
                <Link
                  href={`/collectible/${encodeURIComponent(item.id)}`}
                  className="group relative size-28 overflow-hidden rounded-[1.4rem] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]"
                >
                  <Image
                    src={item.thumb}
                    alt=""
                    fill
                    sizes="112px"
                    priority
                    className="object-cover transition-transform duration-[var(--dur-slow)] group-hover:scale-105"
                  />
                </Link>
              ) : asset ? (
                // The asset is the subject and the arrow is the verb, so the
                // asset is big and the verb is a mark on the corner of it.
                <span className="relative">
                  <AssetMark asset={asset} size={88} />
                  <span
                    className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full ring-4 ring-[var(--tint-bg)]"
                    style={{ background: asset.color }}
                  >
                    <Icon className="size-4 text-[#0b0d0c]" strokeWidth={2.6} />
                  </span>
                </span>
              ) : (
                <span className="flex size-20 items-center justify-center rounded-full bg-[var(--tint-surface)]">
                  <Icon className="size-8 text-[var(--tint-accent)]" />
                </span>
              )}

              {entry.amount != null ? (
                <p
                  className={cn(
                    'text-display mt-4 text-[2rem] leading-none tabular-nums',
                    meta.tone === 'in' && 'text-positive',
                  )}
                >
                  {sign}
                  {denomination}
                </p>
              ) : (
                <p className="text-display mt-4 text-[1.6rem] leading-none">{item?.shortName ?? meta.label}</p>
              )}

              <p className="mt-1.5 text-[0.85rem] text-[var(--tint-muted-foreground)] tabular-nums">
                {entry.usd != null ? `${formatUsd(entry.usd)} · ` : ''}
                {timeAgo(entry.at, { long: true })}
              </p>

              {/* Settled, which is the one thing you want to know before any
                  of the detail underneath. */}
              <p className="mt-3 flex items-center gap-1.5 rounded-full bg-positive/15 px-3 py-1 text-[0.74rem] font-semibold text-positive">
                <Check className="size-3.5" strokeWidth={3} />
                Confirmed
              </p>
            </section>

            {counterparty ? (
              <Link
                href={`/u/${counterHandle}`}
                className="flex items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-3 transition-colors hover:bg-[var(--tint-raised)]"
              >
                <AccountAvatar account={counterparty} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.7rem] text-[var(--tint-muted-foreground)]">{meta.story}</span>
                  <span className="block overflow-hidden text-[0.92rem] font-semibold text-ellipsis whitespace-nowrap">
                    {entry.counterparty}
                  </span>
                </span>
                <ExternalLink className="mr-1 size-4 shrink-0 text-[var(--tint-muted-foreground)]" />
              </Link>
            ) : entry.counterparty ? (
              <div className="rounded-2xl bg-[var(--tint-surface)] p-3.5">
                <p className="text-[0.7rem] text-[var(--tint-muted-foreground)]">{meta.story}</p>
                <p className="mt-0.5 text-[0.92rem] font-semibold">{entry.counterparty}</p>
              </div>
            ) : null}

            <Section title="Details" collapsible>
              <dl className="flex flex-col gap-0.5 rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.82rem]">
                {item ? (
                  <Row label="Collectible" value={item.shortName} />
                ) : asset ? (
                  <Row label="Asset" value={`${asset.name} · ${asset.ticker}`} />
                ) : null}
                {collection ? <Row label="Collection" value={collection.name} /> : null}
                <Row
                  label="Deck"
                  value={account?.name ?? 'Market'}
                  badge={account ? <AccountAvatar account={account} size={18} /> : undefined}
                />
                <Row label="When" value={formatDate(entry.at)} />
                {entry.amount != null ? (
                  <>
                    <Row label="Amount" value={denomination} />
                    <Row label="Network fee" value={`${formatBsv(NETWORK_FEE)} BSV`} />
                  </>
                ) : null}
              </dl>
            </Section>

            {/* Shut on arrival: hex is reference, not reading. */}
            <Section title="On chain" collapsible defaultOpen={false}>
              <dl className="flex flex-col gap-0.5 rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.82rem]">
                <Row label="Transaction" value={`${txid.slice(0, 8)}…${txid.slice(-6)}`} mono href={explorerTx(txid)} />
                <Row label="Block" value={height.toLocaleString('en-US')} mono href={explorerBlock(height)} />
                <Row
                  label="Confirmations"
                  value={confirmations > 9999 ? '9,999+' : confirmations.toLocaleString('en-US')}
                  mono
                />
              </dl>

              <div className="mt-1.5 flex gap-2">
                <Button
                  variant="secondary"
                  size="xl"
                  className="flex-1 bg-[var(--tint-surface)]"
                  onClick={() => copy(txid, 'Transaction id copied')}
                >
                  <Copy className="size-4" />
                  Copy id
                </Button>
                <Button variant="secondary" size="xl" className="flex-1 bg-[var(--tint-surface)]" asChild>
                  <a href={explorerTx(txid)} target="_blank" rel="noreferrer noopener">
                    <ExternalLink className="size-4" />
                    Explorer
                  </a>
                </Button>
              </div>
            </Section>

            {item ? (
              <Button variant="brand" size="xl" className="w-full" asChild>
                <Link href={`/collectible/${encodeURIComponent(item.id)}`}>Open {item.shortName}</Link>
              </Button>
            ) : asset ? (
              <Button variant="brand" size="xl" className="w-full" asChild>
                <Link href={`/coins/${asset.id}`}>Open {asset.name}</Link>
              </Button>
            ) : null}
          </div>
        </Screen>
      </div>
    </Tint>
  );
}

/**
 * A heading you can put away.
 *
 * Most of what is on this screen is reference rather than reading: the hash,
 * the block, the confirmation count are there for the one time in fifty that
 * somebody wants them, and the rest of the time they are a wall of hex between
 * you and the button at the bottom. So On chain arrives shut and Details
 * arrives open, and both say which they are with the same chevron.
 *
 * Grid rows rather than height: a panel that animates to a measured pixel
 * value has to be measured, and gets it wrong the moment the content inside it
 * reflows.
 */
function Section({
  title,
  children,
  collapsible = false,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (!collapsible) {
    return (
      <section>
        <h2 className="mb-2 px-0.5 text-[0.95rem] font-bold">{title}</h2>
        {children}
      </section>
    );
  }

  return (
    <section>
      <h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mb-2 flex w-full items-center justify-between gap-2 px-0.5 text-[0.95rem] font-bold"
        >
          {title}
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-[var(--tint-muted-foreground)] transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
              open && 'rotate-180',
            )}
          />
        </button>
      </h2>
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
        aria-hidden={!open}
      >
        <div className="flex min-h-0 flex-col gap-1.5 overflow-hidden">{children}</div>
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  mono = false,
  href,
  badge,
}: {
  label: string;
  value: string;
  mono?: boolean;
  /** Somewhere on chain. Underlined and in the brand, because it leaves. */
  href?: string;
  /** A face beside the label, for a row that is about somebody. */
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="flex shrink-0 items-center gap-2 text-[var(--tint-muted-foreground)]">
        {badge}
        {label}
      </dt>
      <dd
        className={cn(
          'min-w-0 overflow-hidden text-right font-medium text-ellipsis whitespace-nowrap',
          mono && 'font-mono text-[0.76rem]',
        )}
      >
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="text-brand-ink underline underline-offset-2 transition-opacity hover:opacity-80"
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
