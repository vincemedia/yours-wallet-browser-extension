'use client';

import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { ArrowLeftRight, Check, Plus, X } from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { EmptyState } from '@/components/empty-state';
import { CounterSheet } from '@/components/market/counter-sheet';
import { TradeAccepted } from '@/components/market/trade-toast';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { usd } from '@/lib/data/market';
import { tradesFor } from '@/lib/data/trades';
import { formatBsv, formatUsd, timeAgo } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import { useState } from 'react';
import { useApp } from '@/lib/stores/app-store';
import { balanceOf, canCounter, termsOf, theirAnswer, waitingOn, type Terms } from '@/lib/trade-terms';
import { useAccount } from '@/lib/use-account';
import type { Trade, TradeCounter } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Swaps: their cards for yours.
 *
 * Every proposal shows both piles with their values, and the balance between
 * them. That is the entire decision — whether a trade is fair is a subtraction,
 * and a UI that makes you do it yourself is a UI that gets declined out of
 * caution. So the balance sits between the two piles, where the subtraction is
 * happening, rather than in a footer underneath them.
 *
 * Grouped by whether it is your move. A flat list mixes four offers waiting on
 * an answer with two you sent and can only wait on, and gives them the same
 * weight — which is how a tab badge saying 4 ends up meaning nothing. Yours
 * first, theirs after, each under a heading that counts.
 */
export default function TradesPage() {
  const account = useAccount();
  // Yours first, then the seeded ones. A swap you proposed two taps ago that
  // does not appear in the list of swaps is a swap you have to take on faith.
  const sent = useApp((s) => s.proposals)[account.id];
  const trades = [...(sent ?? []), ...tradesFor(account.id)];
  const verdicts = useApp((s) => s.tradeVerdicts);
  const answerTrade = useApp((s) => s.answerTrade);
  const settleTrade = useApp((s) => s.settleTrade);
  const threads = useApp((s) => s.counters);
  const counter = useApp((s) => s.counter);
  const [countering, setCountering] = useState<Trade | null>(null);

  const open = trades.filter((t) => !verdicts[t.id]);
  // Whose move it is, after however many rounds. A trade you countered is one
  // you are waiting on, however it arrived.
  const needsYou = open.filter((t) => waitingOn(t, threads[t.id]) === 'you');
  const waiting = open.filter((t) => waitingOn(t, threads[t.id]) !== 'you');
  const settled = trades.filter((t) => verdicts[t.id]);

  if (!trades.length) {
    return (
      <div className="px-4 pt-4">
        <EmptyState
          title="No swaps on the table"
          body="Mark a folder as For trade and collectors can see what you'd part with. Offers land here."
          action={{ label: 'Open your collection', href: '/collection' }}
        />
      </div>
    );
  }

  const answer = (trade: Trade) => {
    const terms = termsOf(trade, threads[trade.id]);
    return (verdict: 'accepted' | 'declined') => {
      answerTrade(trade.id, verdict);
      // Accepting a swap has to actually move the cards, or the balance the
      // card spent four lines justifying never happens. Whatever the terms
      // ended up being after the haggling, not what they opened at.
      if (verdict === 'accepted') {
        settleTrade(account.id, {
          give: terms.yours,
          take: terms.theirs,
          sweetener: terms.sweetener,
        });
        // Two piles changing hands is a picture, not a sentence.
        toast.custom(
          () => (
            <TradeAccepted
              mine={account}
              counterparty={trade.counterparty}
              counterpartyHandle={trade.counterpartyHandle}
              gave={terms.yours}
              got={terms.theirs}
              sweetener={terms.sweetener}
            />
          ),
          { duration: 6000 },
        );
      } else {
        toast.info('Trade declined', {
          description: `${trade.counterparty} @${trade.counterpartyHandle}`,
        });
      }
    };
  };

  /**
   * Send a counter, and have it answered.
   *
   * A negotiation nobody replies to is a form. The rule they answer by lives
   * in `trade-terms`; the wait is here, because a reply that lands in the same
   * frame as the send reads as the app arguing with itself.
   */
  const send = (trade: Trade) => (next: Terms & { note?: string }) => {
    counter(trade.id, { by: 'you', ...next });
    toast.success(`Countered ${trade.counterparty}`, {
      description: 'Waiting on them.',
    });

    const thread = [...(threads[trade.id] ?? []), { by: 'you' as const }];
    const reply = theirAnswer(next, thread as never[]);

    window.setTimeout(() => {
      if (reply.verdict === 'countered') {
        counter(trade.id, {
          by: 'them',
          theirs: next.theirs,
          yours: next.yours,
          sweetener: reply.sweetener,
          note: 'Meet you in the middle.',
        });
        toast.info(`${trade.counterparty} countered back`, {
          description: 'Their move is on the card.',
        });
        return;
      }
      if (reply.verdict === 'accepted') {
        answerTrade(trade.id, 'accepted');
        settleTrade(account.id, {
          give: next.yours,
          take: next.theirs,
          sweetener: next.sweetener,
        });
        toast.custom(
          () => (
            <TradeAccepted
              mine={account}
              counterparty={trade.counterparty}
              counterpartyHandle={trade.counterpartyHandle}
              gave={next.yours}
              got={next.theirs}
              sweetener={next.sweetener}
            />
          ),
          { duration: 6000 },
        );
        return;
      }
      answerTrade(trade.id, 'declined');
      toast.info(`${trade.counterparty} passed`, {
        description: 'Too far apart on that one.',
      });
    }, 2600);
  };

  return (
    <div className="flex flex-col gap-6 px-4 pt-3">
      {needsYou.length ? (
        <Group title="Your move" count={needsYou.length} tone="urgent">
          {needsYou.map((trade) => (
            <TradeCard
              key={trade.id}
              trade={trade}
              thread={threads[trade.id]}
              onAnswer={answer(trade)}
              onCounter={() => setCountering(trade)}
            />
          ))}
        </Group>
      ) : null}

      {waiting.length ? (
        <Group title="Waiting on them" count={waiting.length}>
          {waiting.map((trade) => (
            <TradeCard
              key={trade.id}
              trade={trade}
              thread={threads[trade.id]}
              onAnswer={answer(trade)}
              onCounter={() => setCountering(trade)}
            />
          ))}
        </Group>
      ) : null}

      {settled.length ? (
        <Group title="Settled" count={settled.length}>
          {settled.map((trade) => (
            <TradeCard key={trade.id} trade={trade} thread={threads[trade.id]} verdict={verdicts[trade.id]} />
          ))}
        </Group>
      ) : null}

      {countering ? (
        <CounterSheet
          open
          onOpenChange={(next) => !next && setCountering(null)}
          terms={termsOf(countering, threads[countering.id])}
          counterparty={countering.counterparty}
          counterpartyHandle={countering.counterpartyHandle}
          onSend={send(countering)}
        />
      ) : null}
    </div>
  );
}

/**
 * A heading that counts.
 *
 * The number is the point: "Your move 4" is a queue with a length, where four
 * identical cards in a row is just a page.
 */
function Group({
  title,
  count,
  tone = 'calm',
  children,
}: {
  title: string;
  count: number;
  tone?: 'urgent' | 'calm';
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="flex items-center gap-2 px-0.5 text-[0.95rem] font-bold">
        {title}
        <span
          className={cn(
            'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.68rem] font-bold tabular-nums',
            tone === 'urgent' ? 'bg-brand text-primary-foreground' : 'bg-secondary text-muted-foreground',
          )}
        >
          {count}
        </span>
      </h2>
      {children}
    </section>
  );
}

function TradeCard({
  trade,
  thread,
  verdict,
  onAnswer,
  onCounter,
}: {
  trade: Trade;
  /** Rounds of haggling since it arrived, oldest first. */
  thread?: TradeCounter[];
  verdict?: 'accepted' | 'declined';
  onAnswer?: (verdict: 'accepted' | 'declined') => void;
  onCounter?: () => void;
}) {
  const rounds = thread ?? [];
  // The terms in force, not the ones it opened at. A card showing the first
  // offer while the buttons answer the latest one is worse than no thread.
  const terms = termsOf(trade, rounds);
  const theirs = valueOfIds(terms.theirs);
  const yours = valueOfIds(terms.yours);
  const mine = waitingOn(trade, rounds) === 'you';
  const incoming = mine;
  // Positive means the trade favours you once the sweetener is counted.
  const balance = balanceOf(terms);

  return (
    <article className={cn('overflow-hidden rounded-[1.5rem] bg-surface', verdict && 'opacity-60')}>
      <header className="flex items-center gap-3 p-3.5 pb-2.5">
        {/* Who they are is a page, not a string. A collector weighing an
            offer wants to see what the other side holds, and that is one tap
            from here or it is nowhere. */}
        <Link href={`/u/${trade.counterpartyHandle}`} className="shrink-0">
          <Avatar seed={trade.counterpartyHandle} size={38} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/u/${trade.counterpartyHandle}`}
            className="block truncate text-[0.92rem] leading-tight font-semibold hover:underline"
          >
            {trade.counterparty}
            <span className="ml-1 font-normal text-muted-foreground">@{trade.counterpartyHandle}</span>
          </Link>
          <p className="text-[0.72rem] text-muted-foreground">
            {verdict
              ? `${verdict === 'accepted' ? 'Accepted' : 'Declined'} · ${timeAgo(trade.at)}`
              : `${incoming ? 'Wants to swap' : 'You offered'} · ${timeAgo(trade.at)}`}
          </p>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-1 text-[0.62rem] font-bold tracking-wide uppercase',
            incoming ? 'bg-brand text-primary-foreground' : 'bg-secondary text-muted-foreground',
          )}
        >
          {incoming ? 'Incoming' : 'Sent'}
        </span>
      </header>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3.5">
        <Pile label="They give" ids={terms.theirs} value={theirs.bsv} />
        {/* The verdict, between the two things being compared. In a footer it
            was a fact about the card; here it is the answer to the question
            the two piles either side of it are asking. */}
        <span className="flex shrink-0 flex-col items-center gap-1">
          <ArrowLeftRight className="size-4 text-muted-foreground" />
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[0.7rem] leading-none font-bold whitespace-nowrap tabular-nums',
              balance >= 0 ? 'bg-positive/15 text-positive' : 'bg-destructive/15 text-destructive',
            )}
          >
            {balance >= 0 ? '+' : '−'}
            {formatBsv(Math.abs(balance))}
          </span>
        </span>
        <Pile label="You give" ids={terms.yours} value={yours.bsv} align="end" />
      </div>

      {terms.sweetener !== 0 ? (
        <p className="mt-2.5 px-3.5 text-[0.76rem] text-muted-foreground">
          {terms.sweetener > 0 ? (
            <>
              Plus <span className="font-semibold text-positive tabular-nums">{formatBsv(terms.sweetener)} BSV</span>{' '}
              from them
            </>
          ) : (
            <>
              You add <span className="font-semibold tabular-nums">{formatBsv(Math.abs(terms.sweetener))} BSV</span>
            </>
          )}
        </p>
      ) : null}

      {/* The last thing anybody said, and how many times it has gone round.
          The full history is not worth a card's height: what matters is the
          offer in force, who said it, and whether there is room for another. */}
      {rounds.length ? (
        <div className="mt-2.5 flex items-center gap-2 px-3.5">
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] font-bold tracking-wide text-muted-foreground uppercase">
            Round {rounds.length}
          </span>
          <p className="min-w-0 flex-1 truncate text-[0.74rem] text-muted-foreground">
            {rounds[rounds.length - 1].by === 'you' ? 'You countered' : `${trade.counterparty} countered`}
            {rounds[rounds.length - 1].note ? ` · “${rounds[rounds.length - 1].note}”` : ''}
          </p>
        </div>
      ) : trade.note ? (
        <p className="mt-2 px-3.5 text-[0.78rem] text-pretty text-muted-foreground italic">“{trade.note}”</p>
      ) : null}

      <div className="mt-3 flex items-center gap-2 bg-background/40 px-3.5 py-3">
        <p className="min-w-0 flex-1 truncate text-[0.76rem] text-muted-foreground tabular-nums">
          {formatUsd(usd(Math.abs(balance)))} {balance >= 0 ? 'in your favour' : 'against you'}
        </p>
        {onAnswer ? (
          incoming ? (
            <>
              <Button variant="secondary" size="icon-xl" aria-label="Decline" onClick={() => onAnswer('declined')}>
                <X className="size-[1.1rem]" />
              </Button>
              {/* The third answer. Between accept and decline sits every deal
                  that was nearly right, and by construction most of them are:
                  two collections rarely mirror each other exactly. */}
              {onCounter && canCounter(rounds) ? (
                <Button variant="secondary" size="icon-xl" aria-label="Counter" onClick={onCounter}>
                  <ArrowLeftRight className="size-[1.1rem]" />
                </Button>
              ) : null}
              <Button variant="brand" size="xl" onClick={() => onAnswer('accepted')}>
                <Check className="size-4" />
                Accept
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="xl" onClick={() => onAnswer('declined')}>
              Withdraw
            </Button>
          )
        ) : null}
      </div>
    </article>
  );
}

function Pile({
  label,
  ids,
  value,
  align = 'start',
}: {
  label: string;
  ids: string[];
  value: number;
  align?: 'start' | 'end';
}) {
  return (
    <div className={cn('min-w-0', align === 'end' && 'text-right')}>
      <p className="text-[0.62rem] text-muted-foreground">{label}</p>
      <div className={cn('mt-1 flex gap-1', align === 'end' ? 'justify-end' : 'justify-start')}>
        {ids.slice(0, 3).map((id) => {
          const item = getCollectible(id);
          if (!item) return null;
          return (
            <Link
              key={id}
              href={`/collectible/${encodeURIComponent(id)}`}
              aria-label={item.name}
              className="relative size-12 shrink-0 overflow-hidden rounded-lg"
            >
              <Image src={item.thumb} alt={item.name} fill sizes="48px" className="object-cover" />
            </Link>
          );
        })}
        {ids.length > 3 ? (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-background text-[0.7rem] font-bold text-muted-foreground tabular-nums">
            <Plus className="size-3" />
            {ids.length - 3}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-[0.72rem] font-semibold tabular-nums">{formatBsv(value)} BSV</p>
    </div>
  );
}
