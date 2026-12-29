'use client';

import Link from '@/link';
import { ArrowLeftRight, Banknote, Check, Gift, HandCoins, Tag, X } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { VsMark } from '@/components/market/trade-rows';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { askingPrice, usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { isOpenKind, type Deal, type DealState } from '@/lib/chat';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * A trade, drawn where it was agreed.
 *
 * The same four facts every time: what is changing hands, what it is reckoned
 * to be worth, what is being paid, and what the difference is. A thread is the
 * one place in the app where somebody can say a number and have it mean
 * nothing, so the card puts the book's opinion next to theirs — a bid is a
 * decision, and a decision needs the thing it is measured against.
 *
 * Answering is two buttons and no sheet. What they do is what the dedicated
 * screen would have done; the difference is that the conversation that got you
 * here is still above it afterwards.
 */
export function DealBubble({
  deal,
  state,
  mine,
  name,
  onAccept,
  onDecline,
  onWithdraw,
}: {
  deal: Deal;
  state: DealState;
  /** Whose deal it is. */
  mine: boolean;
  name: string;
  onAccept: () => void;
  onDecline: () => void;
  onWithdraw: () => void;
}) {
  const item = deal.collectibleId ? getCollectible(deal.collectibleId) : undefined;
  const give = (deal.mine ?? []).map(getCollectible).filter(Boolean) as Collectible[];
  const take = (deal.theirs ?? []).map(getCollectible).filter(Boolean) as Collectible[];
  const bsv = deal.bsv ?? deal.amount ?? 0;
  const open = state === 'open' && isOpenKind(deal.kind);

  return (
    <div
      className={cn('flex w-[16.5rem] flex-col gap-2.5 rounded-xl p-2.5', mine ? 'bg-black/15' : 'bg-background/60')}
    >
      <span
        className={cn(
          'flex items-center gap-1.5 text-[0.68rem] font-bold tracking-wide uppercase',
          mine ? 'text-primary-foreground/80' : 'text-muted-foreground',
        )}
      >
        <Mark kind={deal.kind} />
        {HEAD[deal.kind]}
      </span>

      {/* What is moving. A swap has two piles; everything else has one card
          or none at all. */}
      {deal.kind === 'swap' ? (
        <div className="flex items-center gap-2">
          <Pile items={mine ? give : take} />
          <ArrowLeftRight className="size-3.5 shrink-0 opacity-60" />
          <Pile items={mine ? take : give} />
        </div>
      ) : item ? (
        <Link href={`/collectible/${encodeURIComponent(item.id)}`} className="flex items-center gap-2.5">
          <Thumb
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="56px"
            radius="rounded-lg"
            className="size-14 shrink-0 bg-background/30"
          />
          <span className="min-w-0">
            <span className="block truncate text-[0.82rem] font-bold">{item.shortName}</span>
            <span
              className={cn(
                'block truncate text-[0.7rem]',
                mine ? 'text-primary-foreground/75' : 'text-muted-foreground',
              )}
            >
              Book says {formatBsv(askingPrice(item))}
            </span>
          </span>
        </Link>
      ) : null}

      {/* The money, and what it is measured against. */}
      {bsv > 0 ? (
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[1.05rem] leading-none font-bold tabular-nums">
            {formatBsv(bsv)} <span className="text-[0.7rem] font-semibold opacity-70">BSV</span>
          </span>
          <span
            className={cn('text-[0.72rem] tabular-nums', mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}
          >
            {item ? <VsMark price={bsv} reference={askingPrice(item)} /> : formatUsd(usd(bsv))}
          </span>
        </div>
      ) : null}

      {open ? (
        mine ? (
          <div className="flex items-center justify-between gap-2">
            <span className={cn('text-[0.74rem]', mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
              Waiting on {name}
            </span>
            <button
              type="button"
              onClick={onWithdraw}
              className="text-[0.74rem] font-semibold underline underline-offset-2 opacity-80 hover:opacity-100"
            >
              Withdraw
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="h-9 flex-1 rounded-full" onClick={onDecline}>
              <X className="size-3.5" />
              No
            </Button>
            <Button variant="brand" size="sm" className="h-9 flex-[1.4] rounded-full" onClick={onAccept}>
              <Check className="size-3.5" />
              {ACCEPT[deal.kind]}
            </Button>
          </div>
        )
      ) : (
        <span
          className={cn(
            'flex items-center gap-1.5 text-[0.74rem] font-semibold',
            state === 'accepted'
              ? mine
                ? 'text-primary-foreground'
                : 'text-positive'
              : mine
                ? 'text-primary-foreground/70'
                : 'text-muted-foreground',
          )}
        >
          {state === 'accepted' ? <Check className="size-3.5" /> : null}
          {isOpenKind(deal.kind) ? ENDED[state] : deal.kind === 'paid' ? 'Sent' : 'Handed over'}
        </span>
      )}
    </div>
  );
}

const HEAD: Record<Deal['kind'], string> = {
  bid: 'Offer',
  sale: 'For sale',
  swap: 'Swap',
  ask: 'Payment request',
  paid: 'Payment',
  gift: 'Gift',
};

/** What the yes button says, because "Accept" is four different things. */
const ACCEPT: Record<Deal['kind'], string> = {
  bid: 'Sell it',
  sale: 'Buy it',
  swap: 'Swap',
  ask: 'Pay',
  paid: '',
  gift: '',
};

const ENDED: Partial<Record<DealState, string>> = {
  accepted: 'Done',
  declined: 'Turned down',
  withdrawn: 'Withdrawn',
};

function Mark({ kind }: { kind: Deal['kind'] }) {
  const Icon =
    kind === 'swap'
      ? ArrowLeftRight
      : kind === 'sale'
        ? Tag
        : kind === 'gift'
          ? Gift
          : kind === 'paid'
            ? Banknote
            : HandCoins;
  return <Icon className="size-3.5" />;
}

/** One side of a swap, as pictures. */
function Pile({ items }: { items: Collectible[] }) {
  if (!items.length) {
    return (
      <span className="flex h-12 flex-1 items-center justify-center rounded-lg bg-background/30 text-[0.7rem] opacity-70">
        Nothing
      </span>
    );
  }
  return (
    <span className="flex flex-1 -space-x-3">
      {items.slice(0, 3).map((item) => (
        <Thumb
          key={item.id}
          src={item.thumb}
          width={item.width}
          height={item.height}
          sizes="48px"
          radius="rounded-lg"
          className="size-12 bg-background/30 ring-2 ring-surface"
        />
      ))}
    </span>
  );
}
