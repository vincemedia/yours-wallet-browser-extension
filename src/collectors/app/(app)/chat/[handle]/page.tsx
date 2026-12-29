'use client';

import { useEffect, useRef, useState } from 'react';
import Link from '@/link';
import { toast } from 'sonner';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Check,
  Gift,
  HandCoins,
  Images,
  Plus,
  SendHorizonal,
  ShieldQuestion,
  Slash,
  Tag,
} from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { DealBubble } from '@/components/chat/deal-bubble';
import { EcosystemTag } from '@/components/chat/ecosystem-tag';
import { Thumb } from '@/components/collectible/thumb';
import { Screen } from '@/components/shell/screen';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import {
  addressOf,
  COMMANDS,
  dealLine,
  ecosystemFor,
  isOpenKind,
  parseCommand,
  showable,
  whoisOf,
  type ChatMessage,
  type Deal,
  type DealState,
} from '@/lib/chat';
import { matchesFor } from '@/lib/data/community';
import { getCollectible } from '@/lib/data/collections';
import { quote } from '@/lib/data/fees';
import { askingPrice } from '@/lib/data/market';
import { rng } from '@/lib/rng';
import { personaFor } from '@/lib/data/personas';
import { formatBsv, timeAgo } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useThread } from '@/lib/use-chat';
import { useWanted } from '@/lib/use-wants';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One conversation.
 *
 * The thing two collectors do before they trade is talk, and this app could
 * do everything either side of that and not the thing itself.
 *
 * So the trades happen here too. A bid on something they hold, a price on
 * something of yours, a swap off the two want lists, money sent, money asked
 * for, a card handed over: each one lands in the thread as the deal it is,
 * carries its own numbers against what the book says, and is answered with
 * two buttons where it was made. What answering does is the same store action
 * the dedicated screen would have called — the difference is that the
 * conversation that agreed it is still sitting above it afterwards.
 *
 * Which is the argument for any of this being in a chat at all. A deal struck
 * in a thread and settled three screens away leaves no record of what was
 * actually said, and "as agreed" is doing a lot of work in a wallet.
 *
 * Cards go in the thread as cards. A conversation about a collectible that
 * can only name it is a conversation happening next to the app rather than
 * in it.
 */
/** What they say when they go for it, and when they do not. */
const YES: Record<Deal['kind'], string> = {
  bid: 'Done. It is yours.',
  sale: 'Taken, thanks.',
  swap: 'That works. Sent.',
  ask: 'Sent it over.',
  paid: '',
  gift: '',
};

const NO: Record<Deal['kind'], string> = {
  bid: 'Not at that, sorry.',
  sale: 'A bit rich for me.',
  swap: 'I would want more on your side.',
  ask: 'Not right now.',
  paid: '',
  gift: '',
};

/** What a toast says when you take one of theirs. */
const DONE: Record<Deal['kind'], string> = {
  bid: 'Sold',
  sale: 'Bought',
  swap: 'Swapped',
  ask: 'Paid',
  paid: '',
  gift: '',
};

/** A number typed after a verb, with whatever else was in there stripped. */
const amountOf = (rest: string) => rest.replace(/[^0-9.]/g, '');

/** What this deck has to still be holding for a deal of theirs to be takeable. */
function mustHold(deal: Deal): string[] {
  if (deal.kind === 'bid' && deal.collectibleId) return [deal.collectibleId];
  if (deal.kind === 'swap') return deal.theirs ?? [];
  return [];
}

export default function ChatPage({ params }: { params: { handle: string } }) {
  const { handle } = params;
  const account = useAccount();
  const thread = useThread(handle);
  const say = useApp((s) => s.say);
  const hear = useApp((s) => s.hear);
  const markRead = useApp((s) => s.markChatRead);
  const deals = useApp((s) => s.chatDeals);
  const settleChatDeal = useApp((s) => s.settleChatDeal);
  const buy = useApp((s) => s.buy);
  const sell = useApp((s) => s.sell);
  const settleTrade = useApp((s) => s.settleTrade);
  const charge = useApp((s) => s.charge);
  const handOver = useApp((s) => s.handOver);
  const arrive = useApp((s) => s.arrive);
  const wanted = useWanted();

  const [draft, setDraft] = useState('');
  /** Which picker is open, and what picking something is for. */
  const [picking, setPicking] = useState<null | 'show' | 'gift' | 'sell' | 'bid'>(null);
  /** A deal waiting on a number. */
  const [pricing, setPricing] = useState<null | {
    kind: 'bid' | 'sale' | 'ask' | 'paid';
    collectibleId?: string;
    amount: string;
  }>(null);
  /** A number typed with the verb, waiting for the card it is about. */
  const [carried, setCarried] = useState('');
  const [attaching, setAttaching] = useState(false);
  const [helping, setHelping] = useState(false);
  const [whois, setWhois] = useState(false);
  const foot = useRef<HTMLDivElement | null>(null);

  const person = personaFor(handle);
  const eco = ecosystemFor(handle);
  const theirCards = ((person?.owns ?? []).map(getCollectible).filter(Boolean) as Collectible[]).sort(
    (a, b) => a.rank - b.rank,
  );

  // Opened is read. Anything that arrives afterwards is a new thread as far
  // as the list is concerned, which is the only reading that does not need a
  // second timestamp to be right.
  useEffect(() => {
    markRead(handle);
  }, [handle, markRead]);

  useEffect(() => {
    foot.current?.scrollIntoView({ block: 'end' });
  }, [thread.messages.length]);

  /* ------------------------------------------------------------- deals */

  /**
   * What a deal does when it is agreed, from this deck's side.
   *
   * Every branch is the store action the dedicated screen would have called:
   * a bid taken is a sale, a sale taken is a buy, a swap is a settled trade,
   * a request paid is a charge. The thread is where it was agreed, not a
   * second implementation of agreeing.
   */
  function settle(deal: Deal, fromMe: boolean) {
    const item = deal.collectibleId ? getCollectible(deal.collectibleId) : undefined;
    const bsv = deal.bsv ?? 0;

    switch (deal.kind) {
      case 'bid':
        // Cash for a card the other side holds.
        if (fromMe && item) {
          buy(account.id, { collectibleId: item.id, price: bsv, from: thread.name });
        } else if (item) {
          sell(account.id, {
            collectibleId: item.id,
            proceeds: quote(bsv, item.collection).proceeds,
          });
        }
        return;
      case 'sale':
        if (fromMe && item) {
          sell(account.id, {
            collectibleId: item.id,
            proceeds: quote(bsv, item.collection).proceeds,
          });
        } else if (item) {
          buy(account.id, { collectibleId: item.id, price: bsv, from: thread.name });
        }
        return;
      case 'swap':
        settleTrade(account.id, {
          give: (fromMe ? deal.mine : deal.theirs) ?? [],
          take: (fromMe ? deal.theirs : deal.mine) ?? [],
          sweetener: 0,
        });
        return;
      case 'ask':
        if (fromMe) {
          arrive(account.id, {
            kind: 'payment',
            from: thread.name,
            handle,
            assetId: 'bsv',
            ticker: 'BSV',
            amount: bsv,
            note: 'Settled in the thread',
          });
        } else {
          charge(account.id, 'bsv', bsv, `To ${thread.name}`, handle);
        }
        return;
      default:
        return;
    }
  }

  /**
   * Whether they go for it.
   *
   * Measured rather than rolled, because a bid is a number against another
   * number and a counterparty who takes a terrible offer half the time
   * teaches you that the estimate means nothing. Only the parts the book has
   * no opinion on — how badly they want paying — are left to the dice.
   */
  function theyAgree(deal: Deal, roll: number): boolean {
    const item = deal.collectibleId ? getCollectible(deal.collectibleId) : undefined;
    const bsv = deal.bsv ?? 0;
    switch (deal.kind) {
      case 'bid':
        return item ? bsv >= askingPrice(item) * 0.92 : false;
      case 'sale':
        return item ? bsv <= askingPrice(item) * 1.08 : false;
      case 'swap': {
        const worth = (ids?: string[]) =>
          (ids ?? []).reduce((sum, id) => {
            const card = getCollectible(id);
            return sum + (card ? askingPrice(card) : 0);
          }, 0);
        const theirs = worth(deal.theirs);
        return theirs === 0 || worth(deal.mine) >= theirs * 0.8;
      }
      case 'ask':
        return bsv <= 0.02 || roll < 0.5;
      default:
        return false;
    }
  }

  /**
   * A deal of mine, answered.
   *
   * Reads the store rather than the closure: between making an offer and it
   * being answered you can withdraw it, and a timer that settled a withdrawn
   * deal would be the app arguing with something you already did.
   */
  function theirAnswer(id: string, deal: Deal, roll: number) {
    if (useApp.getState().chatDeals[id] !== 'open') return;
    const yes = theyAgree(deal, roll);
    if (yes) settle(deal, true);
    settleChatDeal(id, yes ? 'accepted' : 'declined');
    hear(handle, { text: yes ? YES[deal.kind] : NO[deal.kind] });
  }

  /** Put one on the table, and let them think about it. */
  function offer(deal: Deal, said?: string) {
    const id = say(handle, { text: said, deal });
    settleChatDeal(id, 'open');
    const r = rng(`chat-reply:${id}`);
    const roll = r.next();
    window.setTimeout(() => theirAnswer(id, deal, roll), 2200 + r.int(200, 1400));
    setDraft('');
    setAttaching(false);
    setPicking(null);
    setPricing(null);
  }

  /** One of theirs, answered by me. */
  function answer(message: ChatMessage, yes: boolean) {
    if (!message.deal) return;
    // Old deals outlive the cards they are about. Taking a bid on something
    // that has already gone would be the app selling a card twice.
    const gone = (yes ? mustHold(message.deal) : []).filter((id) => !account.ownedIds.has(id));
    if (gone.length) {
      toast.error('That one has gone', {
        description: `${getCollectible(gone[0])?.shortName ?? 'The card'} is not in this deck any more.`,
      });
      return;
    }
    if (yes) settle(message.deal, false);
    settleChatDeal(message.id, yes ? 'accepted' : 'declined');
    toast[yes ? 'success' : 'message'](yes ? DONE[message.deal.kind] : 'Turned down', {
      description: dealLine(message.deal),
    });
  }

  /** A swap built out of the two want lists, or nothing to build it from. */
  function proposeSwap() {
    const match = matchesFor(account.ownedIds, wanted.set).find((m) => m.handle === handle);
    if (!match) {
      toast.info('Nothing lines up with them yet', {
        description: 'A swap needs both halves. Heart something they hold and it turns up as a match.',
      });
      setAttaching(false);
      return;
    }
    offer(
      {
        kind: 'swap',
        mine: match.theyWant.slice(0, 2).map((i) => i.id),
        theirs: match.youWant.slice(0, 2).map((i) => i.id),
      },
      `Both our lists say this works. ${match.theyWant[0]?.shortName} for ${match.youWant[0]?.shortName}.`,
    );
  }

  /** Cash, now, with no question attached. */
  function payNow(bsv: number) {
    charge(account.id, 'bsv', bsv, `To ${thread.name}`, handle);
    say(handle, { deal: { kind: 'paid', bsv } });
    setPricing(null);
    setAttaching(false);
    setDraft('');
  }

  /**
   * The menu gets out of the way before the next sheet arrives.
   *
   * Two of these open at once is one of them refusing to take a tap, and
   * the one on top is always the one you have finished with.
   */
  function then(open: () => void) {
    setAttaching(false);
    window.setTimeout(open, 230);
  }

  /** A card, now, for nothing. */
  function giftNow(item: Collectible) {
    handOver(account.id, item.id, thread.name);
    say(handle, { deal: { kind: 'gift', collectibleId: item.id } });
    setPicking(null);
    setAttaching(false);
    setDraft('');
  }

  function run(input: string) {
    const command = parseCommand(input);
    if (!command) {
      say(handle, { text: input });
      return;
    }

    // An unfinished verb with one completion is that verb. The list under
    // the composer has been showing it since the second letter, and refusing
    // what it just offered is the app arguing with its own autocomplete.
    let verb = command.verb;
    if (!command.known) {
      const near = COMMANDS.filter((c) => c.verb.startsWith(verb));
      if (near.length !== 1) {
        toast.error(`No command called /${verb}`, {
          description: 'Type /help for the ones there are.',
        });
        return;
      }
      verb = near[0].verb;
    }

    switch (verb) {
      case 'help':
        setHelping(true);
        return;
      case 'whois':
        setWhois(true);
        return;
      case 'show':
        setPicking('show');
        return;
      case 'gift':
        setPicking('gift');
        return;
      case 'swap':
        proposeSwap();
        return;
      case 'bid':
      case 'sell': {
        // The number can be typed with the verb; the card cannot, so the
        // picker opens either way and the number waits for it. Not in the
        // draft, which the composer clears the moment the command runs.
        setCarried(amountOf(command.rest));
        setPicking(verb === 'bid' ? 'bid' : 'sell');
        return;
      }
      case 'pay':
      case 'ask': {
        const bsv = Number(amountOf(command.rest));
        if (!bsv) {
          setPricing({ kind: verb === 'pay' ? 'paid' : 'ask', amount: '' });
          return;
        }
        if (verb === 'pay') payNow(bsv);
        else offer({ kind: 'ask', bsv }, undefined);
        setDraft('');
        return;
      }
    }
  }

  function submit() {
    const input = draft.trim();
    if (!input) return;
    run(input);
    setDraft('');
  }

  const typing = parseCommand(draft);
  const matches = typing ? COMMANDS.filter((c) => c.verb.startsWith(typing.verb)) : [];

  return (
    <Screen
      back="/community"
      bodyClassName="flex flex-col pb-0"
      title={thread.name}
      eyebrow={addressOf(handle)}
      action={
        <Button variant="secondary" size="sm" className="h-9 rounded-full px-3.5" asChild>
          <Link href={`/u/${handle}`}>
            Showcase
            <ArrowUpRight className="size-3.5" />
          </Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-4 px-4 pt-2 pb-2">
        {/* Who you are talking to, and which host answers for the name. */}
        <button
          type="button"
          onClick={() => setWhois(true)}
          className="flex items-center gap-3 rounded-2xl bg-surface p-3 text-left transition-colors hover:bg-secondary"
        >
          <Avatar seed={handle} size={40} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[0.92rem] font-semibold">{thread.name}</span>
              <EcosystemTag handle={handle} />
            </span>
            <span className="block truncate font-mono text-[0.7rem] text-muted-foreground">
              {addressOf(handle, { qualified: true })}
            </span>
          </span>
          <ShieldQuestion className="size-4 shrink-0 text-muted-foreground" />
        </button>

        {thread.messages.length === 0 ? (
          <p className="px-2 py-8 text-center text-[0.85rem] text-pretty text-muted-foreground">
            Nothing said yet. Ask about something they hold, or hold one of yours up with{' '}
            <span className="font-mono">/show</span>.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {thread.messages.map((message) => (
              <Bubble
                key={message.id}
                message={message}
                name={thread.name}
                // Seeded deals have never been answered, so an actionable one
                // with nothing recorded against it is still open.
                state={deals[message.id] ?? (message.deal && isOpenKind(message.deal.kind) ? 'open' : 'accepted')}
                onAccept={() => answer(message, true)}
                onDecline={() => answer(message, false)}
                onWithdraw={() => settleChatDeal(message.id, 'withdrawn')}
              />
            ))}
          </ul>
        )}
        <div ref={foot} />
      </div>

      {/* The composer, pinned over the tab bar. */}
      <div className="sticky bottom-0 z-20 mt-auto bg-background/92 px-4 pt-2 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+5.5rem))] backdrop-blur-xl">
        {matches.length ? (
          <ul className="mb-2 overflow-hidden rounded-2xl bg-surface">
            {matches.map((c) => (
              <li key={c.verb}>
                <button
                  type="button"
                  onClick={() => setDraft(`/${c.verb} `)}
                  className="flex w-full items-baseline gap-2 px-3.5 py-2 text-left transition-colors hover:bg-secondary"
                >
                  <span className="font-mono text-[0.8rem] font-semibold">/{c.verb}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.74rem] text-muted-foreground">{c.summary}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex items-end gap-2">
          {/* Everything the thread can do, in words. The commands are faster
              once you know them and invisible until you do. */}
          <Button
            variant="secondary"
            size="icon-xl"
            aria-label="Put something on the table"
            onClick={() => setAttaching(true)}
          >
            <Plus className="size-[1.2rem]" />
          </Button>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, 500))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder="Message, or / for commands"
            className="max-h-28 min-h-13 flex-1 resize-none rounded-2xl bg-surface px-4 py-3.5 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <Button variant="brand" size="icon-xl" aria-label="Send" disabled={!draft.trim()} onClick={submit}>
            <SendHorizonal className="size-[1.1rem]" />
          </Button>
        </div>
      </div>

      {/* ------------------------------------------------------- the sheets */}

      {/* What you can put on the table. Every row is a trade this app already
          does somewhere else, done here instead — and answered here, which is
          the whole point of moving them. */}
      <BottomSheet
        open={attaching}
        onOpenChange={setAttaching}
        title="Put something on the table"
        description={`Answered by ${thread.name}, here`}
      >
        <ul className="flex flex-col gap-1.5">
          <Doing
            icon={Images}
            label="Hold a card up"
            hint="Just to show them"
            onSelect={() => then(() => setPicking('show'))}
          />
          <Doing
            icon={HandCoins}
            label="Offer cash for one of theirs"
            hint={theirCards.length ? `They hold ${theirCards.length}` : 'Nothing of theirs to bid on'}
            onSelect={() => then(() => setPicking('bid'))}
          />
          <Doing
            icon={Tag}
            label="Put a price on one of yours"
            hint="They can take it on the spot"
            onSelect={() => then(() => setPicking('sell'))}
          />
          <Doing
            icon={ArrowLeftRight}
            label="Propose a swap"
            hint="Built from what your two lists agree on"
            onSelect={() => then(proposeSwap)}
          />
          <Doing
            icon={Banknote}
            label="Send BSV"
            hint="Goes now"
            onSelect={() => then(() => setPricing({ kind: 'paid', amount: '' }))}
          />
          <Doing
            icon={HandCoins}
            label="Ask for BSV"
            hint="A request they can pay in one tap"
            onSelect={() => then(() => setPricing({ kind: 'ask', amount: '' }))}
          />
          <Doing icon={Gift} label="Hand one over" hint="For nothing" onSelect={() => then(() => setPicking('gift'))} />
        </ul>
      </BottomSheet>

      <BottomSheet
        open={picking !== null}
        onOpenChange={(next) => !next && setPicking(null)}
        title={PICK_TITLE[picking ?? 'show']}
        description={picking === 'bid' ? `What ${thread.name} holds` : `${thread.name} sees it in the thread`}
      >
        <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto">
          {(picking === 'bid' ? theirCards : showable(account.ownedIds)).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (picking === 'show') {
                  say(handle, { collectibleId: item.id });
                  setPicking(null);
                  setDraft('');
                  return;
                }
                if (picking === 'gift') {
                  giftNow(item);
                  return;
                }
                // A bid or a price needs a number, and the book's own is the
                // one worth starting from.
                const kind = picking === 'bid' ? 'bid' : 'sale';
                const amount = carried || String(Math.round(askingPrice(item) * 10_000) / 10_000);
                setCarried('');
                setPicking(null);
                window.setTimeout(() => setPricing({ kind, collectibleId: item.id, amount }), 230);
              }}
            >
              <Thumb
                src={item.thumb}
                width={item.width}
                height={item.height}
                sizes="(max-width: 448px) 30vw, 128px"
                radius="rounded-xl"
                className="w-full bg-surface"
              />
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* The number. One field, and what it is measured against under it. */}
      <BottomSheet
        open={pricing !== null}
        onOpenChange={(next) => !next && setPricing(null)}
        title={pricing ? PRICE_TITLE[pricing.kind] : ''}
        description={
          pricing?.collectibleId
            ? getCollectible(pricing.collectibleId)?.shortName
            : `${thread.name} sees it straight away`
        }
      >
        {pricing ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline gap-2 rounded-2xl bg-surface px-4 py-3.5">
              <input
                value={pricing.amount}
                onChange={(e) =>
                  setPricing({
                    ...pricing,
                    amount: e.target.value.replace(/[^0-9.]/g, '').slice(0, 10),
                  })
                }
                inputMode="decimal"
                autoFocus
                placeholder="0.0000"
                className="min-w-0 flex-1 bg-transparent text-[1.5rem] font-bold tabular-nums outline-none placeholder:text-muted-foreground"
              />
              <span className="text-[0.8rem] font-semibold text-muted-foreground">BSV</span>
            </div>

            {pricing.collectibleId ? (
              <p className="px-1 text-[0.78rem] text-muted-foreground">
                The book says {formatBsv(askingPrice(getCollectible(pricing.collectibleId)!))} BSV.
              </p>
            ) : null}

            <Button
              variant="brand"
              size="xl"
              className="w-full"
              disabled={!Number(pricing.amount)}
              onClick={() => {
                const bsv = Number(pricing.amount);
                if (!bsv) return;
                if (pricing.kind === 'paid') {
                  payNow(bsv);
                  return;
                }
                offer({
                  kind: pricing.kind,
                  collectibleId: pricing.collectibleId,
                  bsv,
                });
              }}
            >
              {pricing.kind === 'paid' ? 'Send it' : 'Put it to them'}
            </Button>
          </div>
        ) : null}
      </BottomSheet>

      <BottomSheet
        open={helping}
        onOpenChange={setHelping}
        title="Commands"
        description="Every one of them ends somewhere real"
      >
        <ul className="flex flex-col gap-1.5">
          {COMMANDS.map((c) => (
            <li key={c.verb} className="flex flex-col gap-0.5 rounded-2xl bg-surface p-3.5">
              <span className="font-mono text-[0.85rem] font-semibold">{c.usage}</span>
              <span className="text-[0.76rem] text-pretty text-muted-foreground">{c.summary}</span>
            </li>
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet
        open={whois}
        onOpenChange={setWhois}
        title={thread.name}
        description={`What ${eco.name} answers for`}
      >
        <WhoisCard handle={handle} name={thread.name} />
      </BottomSheet>
    </Screen>
  );
}

function Bubble({
  message,
  name,
  state,
  onAccept,
  onDecline,
  onWithdraw,
}: {
  message: ChatMessage;
  name: string;
  state: DealState;
  onAccept: () => void;
  onDecline: () => void;
  onWithdraw: () => void;
}) {
  const mine = message.from === 'me';
  const item = message.collectibleId ? getCollectible(message.collectibleId) : undefined;

  return (
    <li className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'flex max-w-[80%] flex-col gap-2 rounded-2xl px-3.5 py-2.5',
          mine ? 'bg-brand text-primary-foreground' : 'bg-surface',
        )}
      >
        {message.deal ? (
          <DealBubble
            deal={message.deal}
            state={state}
            mine={mine}
            name={name}
            onAccept={onAccept}
            onDecline={onDecline}
            onWithdraw={onWithdraw}
          />
        ) : null}
        {item ? (
          <Link href={`/collectible/${encodeURIComponent(item.id)}`} className="flex items-center gap-2.5">
            <Thumb
              src={item.thumb}
              width={item.width}
              height={item.height}
              sizes="88px"
              radius="rounded-xl"
              className="size-[5.5rem] shrink-0 bg-background/20"
            />
            <span className="min-w-0">
              <span className="block truncate text-[0.85rem] font-bold">{item.shortName}</span>
              <span
                className={cn(
                  'block truncate text-[0.72rem]',
                  mine ? 'text-primary-foreground/75' : 'text-muted-foreground',
                )}
              >
                {item.rarityLabel ?? `Rank ${item.rank}`}
              </span>
            </span>
          </Link>
        ) : null}

        {message.text ? <p className="text-[0.9rem] leading-snug text-pretty">{message.text}</p> : null}

        {message.did ? (
          <Link
            href={message.did.href ?? '#'}
            className={cn(
              'flex items-center gap-1.5 text-[0.8rem] font-semibold',
              mine ? 'text-primary-foreground' : 'text-brand-ink',
            )}
          >
            <Slash className="size-3.5" />
            {message.did.line}
            <ArrowUpRight className="size-3.5" />
          </Link>
        ) : null}

        <span
          className={cn('text-[0.64rem] tabular-nums', mine ? 'text-primary-foreground/70' : 'text-muted-foreground')}
        >
          {mine ? 'You' : name} · {timeAgo(message.at)}
        </span>
      </div>
    </li>
  );
}

/**
 * The attested identity, without transacting.
 *
 * Careful about the difference between what a key proves and what a host
 * merely says: the name and the picture are the ecosystem's word for it, and
 * the card says so rather than presenting both as facts of the same kind.
 */
function WhoisCard({ handle, name }: { handle: string; name: string }) {
  const who = whoisOf(handle, name);
  const eco = ecosystemFor(handle);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5 rounded-2xl bg-surface p-3.5 text-[0.82rem]">
        <Row label="Address" value={who.qualified} mono />
        <Row label="Authority" value={eco.domain} />
        <Row label="Identity key" value={`${who.identityKey.slice(0, 18)}…`} mono />
        <Row label="Messagebox" value={who.messagebox} mono />
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5">
        {who.certificate === 'valid' ? (
          <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-ink" />
        ) : (
          <ShieldQuestion className="mt-0.5 size-4 shrink-0 text-warning" />
        )}
        <p className="text-[0.8rem] leading-snug text-pretty text-muted-foreground">
          {who.certificate === 'valid'
            ? `Certificate valid, checked ${who.checkedAgo}, with ${who.attestations} ${
                who.attestations === 1 ? 'attestation' : 'attestations'
              } from other keys.`
            : 'No valid certificate. The name resolves, but nothing has attested that this key is behind it.'}
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl bg-surface p-3.5">
        <HandCoins className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <p className="text-[0.8rem] leading-snug text-pretty text-muted-foreground">
          Their {listed(who.unverified)} {who.unverified.length === 1 ? 'is' : 'are'} supplied by {eco.name} and
          attested by nobody. The key above is the part that proves anything.
        </p>
      </div>

      <Button variant="secondary" size="xl" className="w-full" asChild>
        <Link href={`/u/${handle}`}>
          <Check className="size-4" />
          See what they hold
        </Link>
      </Button>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={cn(
          'min-w-0 overflow-hidden text-right text-ellipsis whitespace-nowrap',
          mono && 'font-mono text-[0.76rem]',
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** "a, b and c" — a comma-joined list reads as a shrug in a sentence. */
function listed(items: string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const PICK_TITLE: Record<'show' | 'gift' | 'sell' | 'bid', string> = {
  show: 'Hold one up',
  gift: 'Hand one over',
  sell: 'Price one of yours',
  bid: 'Bid on one of theirs',
};

const PRICE_TITLE: Record<'bid' | 'sale' | 'ask' | 'paid', string> = {
  bid: 'Your offer',
  sale: 'Your price',
  ask: 'Ask them for',
  paid: 'Send them',
};

/** One thing the thread can do, as a row. */
function Doing({
  icon: Icon,
  label,
  hint,
  onSelect,
}: {
  icon: typeof HandCoins;
  label: string;
  hint: string;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left transition-colors hover:bg-secondary"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9rem] font-semibold">{label}</span>
          <span className="block truncate text-[0.74rem] text-muted-foreground">{hint}</span>
        </span>
      </button>
    </li>
  );
}
