'use client';

import { useState } from 'react';
import Link from '@/link';
import { Coins, HandCoins, Tag, TrendingUp, Zap } from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { EmptyState } from '@/components/empty-state';
import { SellAllSheet } from '@/components/market/sell-all-sheet';
import { SellSheet } from '@/components/market/sell-sheet';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { setOf, versus, type Bid } from '@/lib/bids';
import { quote } from '@/lib/data/fees';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd, timeAgo } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import { useBids } from '@/lib/use-bids';
import type { Offer } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What people will pay you.
 *
 * The other half of the want list. That screen answers "what would I pay for a
 * thing I want" and has a Caught section with a buy button on it; this one
 * answers "what will somebody pay me", and until now the answer lived as a
 * single figure inside a sheet whose link went to the set's order book rather
 * than to your own cards.
 *
 * Sorted into two, because the decision is different in each. Above the line
 * are the offers near or over what the thing is reckoned to be worth, which
 * are decisions; below it is everything else, which is a standing bid somebody
 * left in case you were desperate. Both measured against the item's own
 * estimate — a floor would tell you every offer on a rare card was generous.
 */
export default function OffersPage() {
  const account = useAccount();
  const { list, good, total } = useBids();
  const [selling, setSelling] = useState<Offer | null>(null);
  const [clearing, setClearing] = useState(false);

  const rest = list.filter((b) => !good.includes(b));
  const bestGain = good.reduce((sum, b) => sum + Math.max(0, b.gain), 0);
  // The figure above is what the bidders are offering; this is what would
  // land. Both, rather than the flattering one: the fee is the difference
  // between a number on a card and a number in the Cash tab.
  const goodTotal = good.reduce((sum, b) => sum + b.offer.price, 0);
  const goodNet = good.reduce((sum, b) => sum + quote(b.offer.price, b.item.collection).proceeds, 0);

  return (
    <Screen back="/community" title="Offers on your cards" eyebrow={account.name}>
      <div className="flex flex-col gap-6 px-4 pt-2">
        {list.length ? (
          <section className="grid grid-cols-2 gap-2">
            <Figure
              label="On the table"
              value={formatUsd(usd(total))}
              hint={`${list.length} ${list.length === 1 ? 'card' : 'cards'}`}
            />
            <Figure
              label="Worth deciding"
              value={formatUsd(usd(good.reduce((s, b) => s + b.offer.price, 0)))}
              hint={bestGain > 0 ? `${formatBsv(bestGain)} BSV over what you paid` : 'None at estimate yet'}
              tone="live"
            />
          </section>
        ) : null}

        {/* One decision, not six. Every offer in "Worth taking" is there
            because it is at or near what the thing is reckoned to be worth,
            which is the same answer six times over — and six sheets is six
            chances to lose your nerve halfway through agreeing with yourself.
            The ones below the line are untouched. */}
        {good.length > 1 ? (
          <div className="flex flex-col gap-1.5">
            <Button variant="brand" size="xl" className="w-full" onClick={() => setClearing(true)}>
              <Zap className="size-4" />
              Sell all {good.length} for {formatUsd(usd(goodNet))}
            </Button>
            <p className="px-1 text-center text-[0.72rem] text-muted-foreground">
              {formatUsd(usd(goodTotal))} offered, {formatUsd(usd(goodTotal - goodNet))} to royalties and fees
            </p>
          </div>
        ) : null}

        {list.length === 0 ? (
          <EmptyState
            title="Nobody has bid yet"
            body="Offers arrive on their own once people can see what you hold. Listing something is the fastest way to find out what the rest of it is really worth."
            action={{ label: 'Your collection', href: '/collection' }}
          />
        ) : null}

        {good.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={TrendingUp} title="Worth taking" hint="At or near estimate" count={good.length} />
            <ul className="flex flex-col gap-2">
              {good.map((bid) => (
                <BidRow key={bid.item.id} bid={bid} onSell={() => setSelling(bid.offer)} />
              ))}
            </ul>
          </section>
        ) : null}

        {rest.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading icon={HandCoins} title="Chancing it" hint="Well under estimate" count={rest.length} />
            <ul className="flex flex-col gap-2">
              {rest.slice(0, 20).map((bid) => (
                <BidRow key={bid.item.id} bid={bid} onSell={() => setSelling(bid.offer)} quiet />
              ))}
            </ul>
          </section>
        ) : null}

        {list.length ? (
          <p className="px-1 pb-2 text-[0.72rem] leading-relaxed text-pretty text-muted-foreground">
            An offer is money somebody has committed, which is the one number on any of these screens that is not a
            guess. What it is measured against is: the estimate is the book&rsquo;s opinion and nobody has agreed to it.
          </p>
        ) : null}
      </div>

      <SellSheet offer={selling} open={Boolean(selling)} onOpenChange={(next) => !next && setSelling(null)} />

      <SellAllSheet bids={good} open={clearing} onOpenChange={setClearing} />
    </Screen>
  );
}

function BidRow({ bid, onSell, quiet = false }: { bid: Bid; onSell: () => void; quiet?: boolean }) {
  const mark = versus(bid);
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3">
      <Link href={`/collectible/${encodeURIComponent(bid.item.id)}`} className="shrink-0">
        <Thumb
          src={bid.item.thumb}
          width={bid.item.width}
          height={bid.item.height}
          sizes="52px"
          radius="rounded-xl"
          className="size-[3.2rem] bg-background"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9rem] font-semibold">{bid.item.shortName}</p>
        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[0.72rem] text-muted-foreground">
          <Avatar seed={bid.offer.fromHandle} size={14} />
          <span className="truncate">
            {setOf(bid)} · {bid.offer.from} · {timeAgo(bid.offer.madeAt)}
          </span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[0.9rem] leading-none font-bold tabular-nums">{formatUsd(usd(bid.offer.price))}</p>
        <p
          className={cn(
            'mt-1 text-[0.68rem] font-semibold tabular-nums',
            mark.tone === 'good' && 'text-positive',
            mark.tone === 'flat' && 'text-brand-ink',
            mark.tone === 'soft' && 'text-muted-foreground',
          )}
        >
          {mark.text}
        </p>
      </div>
      <Button
        variant={quiet ? 'secondary' : 'brand'}
        size="sm"
        className="h-9 shrink-0 rounded-full px-3.5"
        onClick={onSell}
      >
        <Coins className="size-3.5" />
        Sell
      </Button>
    </li>
  );
}

function Heading({
  icon: Icon,
  title,
  hint,
  count,
}: {
  icon: typeof Tag;
  title: string;
  hint?: string;
  count?: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 px-0.5">
      <h2 className="flex items-center gap-2 text-[1rem] font-bold">
        <Icon className="size-4 text-muted-foreground" />
        {title}
        {count ? (
          <span className="text-[0.76rem] font-semibold text-muted-foreground tabular-nums">{count}</span>
        ) : null}
      </h2>
      {hint ? <p className="shrink-0 text-[0.72rem] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function Figure({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: 'live' }) {
  return (
    <div className={cn('rounded-[1.3rem] p-3.5', tone === 'live' ? 'bg-brand text-primary-foreground' : 'bg-surface')}>
      <p
        className={cn(
          'text-[0.62rem] font-semibold tracking-[0.1em] uppercase',
          tone === 'live' ? 'text-primary-foreground/75' : 'text-muted-foreground',
        )}
      >
        {label}
      </p>
      <p className="mt-1 text-[1.25rem] leading-none font-bold tabular-nums">{value}</p>
      <p className={cn('mt-1 text-[0.7rem]', tone === 'live' ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
        {hint}
      </p>
    </div>
  );
}
