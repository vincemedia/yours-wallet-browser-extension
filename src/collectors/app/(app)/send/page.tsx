'use client';
import { useScreenTimeout } from '@/lib/use-screen-timeout';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Image from '@/image';
import { useRouter, useSearchParams } from '@/navigation';
import { toast } from 'sonner';
import { AssetMark } from '@/components/coins/asset-mark';
import { AssetSheet } from '@/components/send/asset-sheet';
import { RecipientSheet } from '@/components/send/recipient-sheet';
import { SwapPickSheet } from '@/components/market/swap-pick-sheet';
import { Thumb } from '@/components/collectible/thumb';
import { SentToast } from '@/components/send/sent-toast';
import { AnimatePresence, motion } from 'motion/react';
import Link from '@/link';
import {
  ArrowDownUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Gift,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  Search,
} from 'lucide-react';
import { YoursLoader } from '@/components/brand/animated-mark';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { GiftWrap, type WrapPhase } from '@/components/send/gift-wrap';
import { GiftWrapSheet } from '@/components/send/gift-wrap-sheet';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { askingPrice, traders } from '@/lib/data/market';
import { amountError, roundAmount, displayAmount } from '@/lib/demo-amount';
import { formatToken, formatUsd, shortAddress } from '@/lib/format';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { handleOf, personaFor } from '@/lib/data/personas';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useHoldings, useLiveAccounts } from '@/lib/use-account';
import type { Account, Asset, Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Sending money.
 *
 * Short on purpose. The amount, who it goes to, and a confirm — this is the
 * plumbing of a collectible wallet, not its product, and a four-step flow here
 * would be four steps of nothing.
 */
/**
 * What a message can be.
 *
 * Two hundred and eighteen characters is what fits in the data a payment can
 * carry alongside everything else it has to say, so it is the real limit
 * rather than a round number somebody liked.
 */
const MESSAGE_MAX = 218;

export default function SendPage() {
  return (
    <Suspense fallback={<YoursLoader />}>
      <Send />
    </Suspense>
  );
}

function Send() {
  const later = useScreenTimeout();
  const params = useSearchParams();
  const router = useRouter();
  const account = useAccount();
  const handOver = useApp((s) => s.handOver);
  const move = useApp((s) => s.move);
  const moveCash = useApp((s) => s.moveCash);
  const charge = useApp((s) => s.charge);
  const decks = useLiveAccounts();

  /**
   * Money or a thing.
   *
   * Sending a collectible used to be reachable only by arriving here with it
   * already chosen — from a card, a folder, a grid. Which is the common case
   * and not the only one: somebody who opens Send meaning to post a card had
   * no way in at all, and nothing on the screen admitted that sending a card
   * was even possible. Two tabs, money first, because that is what most taps
   * on this screen are for.
   */
  const urlItem = params.get('item');
  // Use the handle for showcase links and preserve the ID of a picked deck.
  const urlTo = params.get('to');
  const [mode, setMode] = useState<'cash' | 'item'>(urlItem || params.get('mode') === 'item' ? 'item' : 'cash');
  const [pickedId, setPickedId] = useState<string | null>(urlItem);
  const [pickingItem, setPickingItem] = useState(false);
  // The screen keeps its recipients and its confirmation and loses the
  // keypad: there is nothing to count.
  const item = mode === 'item' ? getCollectible(pickedId ?? '') : undefined;
  const [assetId, setAssetId] = useState(params.get('asset') ?? account.assets[0]?.id ?? 'bsv');
  const [amount, setAmount] = useState('');
  /**
   * Which unit the figure on screen is in.
   *
   * Both are the same money and the app knows the rate, so making somebody do
   * the division is the app refusing to do arithmetic it has already done.
   * What is typed stays typed: flipping converts the number rather than
   * clearing it, because somebody who has entered twenty dollars and wants to
   * see it in BSV has not changed their mind about twenty dollars.
   */
  const [denom, setDenom] = useState<'asset' | 'usd'>('asset');
  const initialDeck = decks.find((d) => d.id !== account.id && d.handle.split('@')[0] === urlTo);
  const [deckId, setDeckId] = useState(initialDeck?.id);
  const [destination, setDestination] = useState<string | null>(
    initialDeck?.name ?? (urlTo ? (personaFor(urlTo)?.name ?? urlTo) : null),
  );
  function chooseRecipient(name: string, id?: string) {
    setDestination(name);
    setDeckId(id);
  }
  const to = destination && destination.length > 32 ? shortAddress(destination, 10, 8) : destination;
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const giftWrap = useApp((s) => s.giftWrap);
  const setGiftWrap = useApp((s) => s.setGiftWrap);
  const [explaining, setExplaining] = useState(false);
  const [pickingAsset, setPickingAsset] = useState(false);
  const [pickingWho, setPickingWho] = useState(false);
  /**
   * A line to go with it.
   *
   * Two hundred and eighteen characters, which is what fits in the data push
   * a payment can carry alongside everything else it has to say. Long enough
   * for why you sent it, short enough that nobody writes a letter.
   */
  const [message, setMessage] = useState('');
  // Only a collectible can be wrapped; money in a bow is a different product.
  const wrapping = Boolean(item) && giftWrap;
  const [phase, setPhase] = useState<WrapPhase>('open');
  const roundUp = useApp((s) => s.roundUp);

  const asset = account.assets.find((a) => a.id === assetId) ?? account.assets[0];
  const ownDeck = decks.find((d) => d.id === deckId && d.id !== account.id);
  const note = message.trim().slice(0, MESSAGE_MAX);
  // Everything this deck holds, for the picker. Sent, not swapped, so there
  // is no band and no spares rule — a present can be the only one you have.
  const sendable = useMemo(
    () => [...account.ownedIds].map(getCollectible).filter(Boolean) as Collectible[],
    [account.ownedIds],
  );
  /**
   * The keyboard, up on arrival.
   *
   * `autoFocus` on a field inside a route that animates in gets eaten often
   * enough to be unreliable, and on iOS a focus call that is not in the first
   * frame does not raise the keyboard at all. One effect, once, after paint.
   */
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (mode === 'item') return;
    const id = window.requestAnimationFrame(() => field.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [mode]);
  const error = amountError(amount, denom === 'usd' ? 2 : asset.decimals);
  const typed = error ? 0 : Number(amount || 0) || 0;
  // Preserve the exact asset quantity across display-only currency flips.
  const [exact, setExact] = useState<number | null>(null);
  const value = exact ?? (denom === 'usd' ? roundAmount(typed / asset.price, asset.decimals) : typed);
  const ready =
    !!destination &&
    (!deckId || !!ownDeck) &&
    (mode === 'item' ? !!item && account.ownedIds.has(item.id) : !error && value > 0 && value <= asset.balance);
  function flip() {
    if (error) return;
    const usd = denom === 'asset';
    setExact(value);
    setAmount(typed || value ? displayAmount(usd ? value * asset.price : value, usd ? 2 : asset.decimals) : '');
    setDenom(usd ? 'usd' : 'asset');
    field.current?.focus();
  }
  const recipient = ownDeck ?? (to ? personaFor(handleOf(to) ?? '') : undefined);
  const confirmed = useRef(false);
  function confirm() {
    if (!ready || confirmed.current || !destination) return;
    confirmed.current = true;
    // Confirm once. Navigating away cancels the animation and redirect only.
    if (item) {
      if (ownDeck) move(account.id, ownDeck.id, [item.id]);
      else handOver(account.id, item.id, destination, note);
    } else if (ownDeck) moveCash(account.id, ownDeck.id, asset.id, value, note);
    else charge(account.id, asset.id, value, note || 'To ' + to, destination);
    setSending(true);
    if (wrapping) {
      later(() => setPhase('closing'), 120);
      later(() => setPhase('sealed'), 900);
      later(() => setPhase('turned'), 1250);
    }
    const broadcast = wrapping ? 2100 : 1000;

    later(() => {
      setSending(false);
      setSent(true);
      if (item) {
        toast.custom(() => <SentToast item={item} recipient={recipient} to={to ?? ''} wrapped={wrapping} />, {
          duration: 5000,
        });
        later(() => router.push(`/collection/${item.collection}`), 2200);
        return;
      }
      toast.custom(
        () => (
          <SentToast
            recipient={recipient}
            to={to ?? ''}
            line={`${formatToken(value, asset.decimals)} ${asset.ticker} to ${to}`}
          />
        ),
        { duration: 5000 },
      );
      later(() => router.push('/coins'), 2200);
    }, broadcast);
  }

  if (sending || sent) {
    return (
      <Screen back="/coins" title={sent ? 'Sent' : 'Sending'}>
        <div className="flex flex-col items-center gap-6 px-6 pt-16 text-center">
          <Handover
            item={item}
            asset={item ? undefined : asset}
            recipient={recipient}
            to={to}
            gone={sent}
            wrap={wrapping ? phase : undefined}
          />
          <div>
            <p className="text-display text-[1.6rem]">
              {item ? item.shortName : `${formatToken(value, asset.decimals)} ${asset.ticker}`}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {sent ? `Delivered to ${to}` : wrapping && phase !== 'turned' ? 'Wrapping…' : 'Broadcasting…'}
            </p>
          </div>
        </div>
      </Screen>
    );
  }

  return (
    <Screen back={item ? `/collection/${item.collection}` : '/coins'} title="Send" eyebrow={`From ${account.name}`}>
      <div className="flex flex-col gap-4 px-4 pt-2">
        {/* Same pill the Cash feed uses, so switching what you are sending
            feels like the same gesture as switching what you are reading. */}
        <div className="flex w-full gap-1 self-start rounded-full bg-surface p-1">
          {(['cash', 'item'] as const).map((which) => (
            <button
              key={which}
              type="button"
              onClick={() => setMode(which)}
              aria-pressed={mode === which}
              className={cn(
                'relative flex-1 rounded-full px-3.5 py-1.5 text-[0.8rem] font-semibold transition-colors',
                mode === which ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {mode === which ? (
                <motion.span
                  aria-hidden
                  layoutId="send-mode-pill"
                  className="absolute inset-0 rounded-full bg-brand"
                  transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
                />
              ) : null}
              <span className="relative">{which === 'cash' ? 'Cash' : 'Collectibles'}</span>
            </button>
          ))}
        </div>

        {mode === 'item' && !item ? (
          // Nothing picked yet: the row is the invitation rather than an
          // empty state, because there is exactly one thing to do here.
          <button
            type="button"
            onClick={() => setPickingItem(true)}
            className="flex items-center gap-3.5 rounded-[1.6rem] bg-surface-raised p-3 text-left transition-colors hover:bg-secondary"
          >
            <PickPreview />
            <span className="min-w-0 flex-1">
              <span className="block text-[1rem] leading-tight font-bold">Pick a collectible</span>
              <span className="block text-[0.74rem] text-muted-foreground">Anything in {account.name}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        ) : null}

        {item ? (
          <button
            type="button"
            onClick={() => setPickingItem(true)}
            className="flex items-center gap-3.5 rounded-[1.6rem] bg-surface-raised p-3 text-left transition-colors hover:bg-secondary"
          >
            {/* Shown as it is. You are about to give this away; a crop of it
                is not the thing you are giving away. */}
            <Image
              src={item.thumb}
              alt=""
              width={item.width}
              height={item.height}
              sizes="96px"
              className="h-16 w-auto max-w-24 shrink-0 rounded-xl object-contain"
            />
            <span className="min-w-0 flex-1">
              <span className="block overflow-hidden text-[1rem] leading-tight font-bold text-ellipsis whitespace-nowrap">
                {item.shortName}
              </span>
              <span className="block overflow-hidden text-[0.74rem] text-ellipsis whitespace-nowrap text-muted-foreground">
                {getCollection(item.collection)?.name}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setPickingAsset(true)}
          className={cn(
            'flex items-center gap-3 rounded-2xl bg-surface p-2 pr-3.5 text-left transition-colors hover:bg-secondary',
            mode === 'item' && 'hidden',
          )}
        >
          <AssetMark asset={asset} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9rem] leading-tight font-semibold">{asset.name}</span>
            <span className="block text-[0.7rem] text-muted-foreground tabular-nums">
              {formatToken(asset.balance, asset.decimals)} {asset.ticker} available
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>

        {/* The balance moved up to the coin row, so this says the one thing
            it is for: how much, and what that is worth.

            The grid of twelve buttons underneath this used to be the way in.
            On a phone that is a second keyboard drawn in HTML, sitting below
            the one the operating system already has and does better — it
            cannot be held down to repeat, it does not know about a decimal
            separator that is a comma, and it took a third of the screen. The
            field is the display now: a real input, focused on arrival, so the
            numeric keyboard comes up by itself and the first tap is a digit
            rather than a tap to begin.

            Laid over the typography rather than replacing it. An input cannot
            be made to size itself to its own text in every browser that
            matters, so the number stays a span with the ticker beside it and
            the field sits on top of the whole block, invisible and holding
            focus. */}
        {/* The swap sits outside the label rather than in it: a button
            inside a label is a button whose click the label also claims. */}
        <div className={cn('relative', mode === 'item' && 'hidden')}>
          <label
            className={cn(
              'group relative block cursor-text rounded-[1.6rem] bg-surface-raised py-5 text-center transition-[box-shadow]',
              'focus-within:ring-2 focus-within:ring-[var(--brand-mint)]/60 focus-within:ring-inset',
            )}
          >
            <input
              ref={field}
              value={amount}
              onChange={(e) => {
                setExact(null);
                setAmount(e.target.value.replace(',', '.'));
              }}
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              aria-label={`Amount in ${denom === 'usd' ? 'US dollars' : asset.ticker}`}
              className="absolute inset-0 w-full cursor-text opacity-0"
            />
            <p
              aria-hidden
              className={cn(
                'text-display pointer-events-none leading-none tabular-nums pt-5 break-all px-2',
                amount.length > 8 ? 'text-xl' : 'text-[2.3rem]',
              )}
            >
              {/* A dollar leads its figure and a ticker follows it, which is
                  how both are written everywhere else. */}
              {denom === 'usd' ? (
                <span className={cn('mr-0.5 text-[1.5rem] font-semibold', !amount && 'text-muted-foreground')}>$</span>
              ) : null}
              <span className={cn(!amount && 'text-muted-foreground')}>
                {amount.length > 18
                  ? amount.slice(0, 18) + '…'
                  : denom === 'usd' && exact && amount === '0'
                    ? '<0.01'
                    : amount || '0'}
              </span>
              {/* Stands in for the caret the invisible field is hiding. */}
              <span className="ml-0.5 inline-block h-[1.6rem] w-0.5 translate-y-[0.22rem] rounded-full bg-[var(--brand-mint)] opacity-0 transition-opacity group-focus-within:opacity-100 motion-safe:group-focus-within:animate-pulse" />
              {denom === 'asset' ? (
                <span className="ml-2 text-[1rem] font-semibold text-muted-foreground">{asset.ticker}</span>
              ) : null}
            </p>
            <p className="mt-1.5 text-[0.82rem] text-muted-foreground tabular-nums">
              {denom === 'usd'
                ? `${formatToken(value, asset.decimals)} ${asset.ticker}`
                : formatUsd(value * asset.price)}
            </p>
            {error || (typed > 0 && value === 0) ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {error || 'Below the smallest unit'}
              </p>
            ) : value > asset.balance ? (
              <p className="mt-1 text-[0.78rem] font-semibold text-destructive">More than you hold</p>
            ) : null}
          </label>

          <button
            type="button"
            onClick={flip}
            aria-label={denom === 'asset' ? 'Enter the amount in US dollars' : `Enter the amount in ${asset.ticker}`}
            className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1.5 text-[0.7rem] font-bold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowDownUp className="size-3.5" />
            {denom === 'asset' ? 'USD' : asset.ticker}
          </button>
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
            <p className="text-[0.78rem] font-medium text-muted-foreground">To</p>
            <button
              type="button"
              onClick={() => setPickingWho(true)}
              className="flex items-center gap-1 text-[0.76rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <Search className="size-3.5" />
              Handle or key
            </button>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {traders.slice(0, 8).map((trader) => (
              <Recipient
                key={trader.handle}
                name={trader.name}
                handle={trader.handle}
                picked={!deckId && to === trader.name}
                onPick={() => chooseRecipient(trader.name)}
              />
            ))}
          </div>
          {/* Somebody the row does not have: shown once chosen, so the pick
              does not vanish the moment the sheet closes. */}
          {to && (ownDeck || !traders.slice(0, 8).some((t) => t.name === to)) ? (
            <p className="mt-2 px-0.5 text-[0.78rem] font-semibold text-brand-ink wrap-anywhere">
              Sending to {ownDeck?.handle ?? destination}
            </p>
          ) : null}
        </div>

        {item ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface py-3 pr-3 pl-[1.15rem]">
            <Gift className="size-[1.15rem] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-[0.92rem] font-semibold">Gift wrap</span>
                <button
                  type="button"
                  aria-label="What gift wrap does"
                  onClick={() => setExplaining(true)}
                  className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Info className="size-3.5" />
                </button>
              </span>
              <span className="block text-[0.72rem] text-muted-foreground">
                Sealed in a pack they open themselves · 1¢
              </span>
            </span>
            <Switch checked={giftWrap} onCheckedChange={setGiftWrap} />
          </div>
        ) : null}

        {/* Under everything it is about and above the button that sends it,
            which is where somebody writes the line last. */}
        <div className="flex flex-col gap-1.5">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
            rows={2}
            maxLength={MESSAGE_MAX}
            placeholder={item ? 'Say why you sent it (optional)' : 'What it is for (optional)'}
            className="w-full resize-none rounded-2xl bg-surface p-3.5 text-[0.92rem] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <p className="flex items-center justify-between gap-2 px-1 text-[0.7rem] text-muted-foreground">
            <span className="text-pretty">Goes with it, and they see it when it lands.</span>
            <span className={cn('shrink-0 tabular-nums', message.length > MESSAGE_MAX - 20 && 'text-foreground')}>
              {message.length} / {MESSAGE_MAX}
            </span>
          </p>
        </div>

        <Button
          variant="brand"
          size="xl"
          className="w-full min-h-13 h-auto whitespace-normal wrap-anywhere py-3"
          disabled={!ready}
          onClick={confirm}
        >
          <ArrowUpRight className="size-4" />
          {to
            ? wrapping
              ? `Wrap and send to ${to}`
              : `Send to ${to}`
            : mode === 'item'
              ? item
                ? 'Pick someone to send to'
                : 'Pick a collectible first'
              : 'Pick someone to pay'}
        </Button>

        {/* The cent, said out loud on the one screen where "every
            transaction" is most obviously a transaction. A switch in settings
            whose effect is invisible everywhere else is a switch people
            reasonably assume is doing something worse. */}
        {roundUp ? (
          <Link
            href="/settings"
            className="mx-auto flex items-center gap-1.5 py-0.5 text-[0.72rem] text-muted-foreground transition-colors hover:text-foreground"
          >
            <HeartHandshake className="size-3.5" />
            Plus 1¢ to the team
          </Link>
        ) : null}
      </div>

      {item ? <GiftWrapSheet item={item} open={explaining} onOpenChange={setExplaining} /> : null}

      {/* The same list the swap pile uses, minus the spares machinery: when
          you are sending somebody a present, every card is a candidate. */}
      <SwapPickSheet
        open={pickingItem}
        onOpenChange={setPickingItem}
        items={sendable}
        chosenId={item?.id}
        onChoose={(next) => setPickedId(next.id)}
        title="Which one?"
        description={`Anything in ${account.name}. One tap sends it on its way.`}
        spares={false}
      />

      {/* Both of these belong to money rather than to a collectible, but they
          are mounted unconditionally: a sheet that only exists while its
          trigger is on screen is a sheet that cannot animate itself closed. */}
      <AssetSheet
        open={pickingAsset}
        onOpenChange={setPickingAsset}
        assets={account.assets}
        chosenId={asset.id}
        onChoose={(id) => {
          if (id !== asset.id) {
            setAmount('');
            setExact(null);
            setAssetId(id);
          }
        }}
      />
      <RecipientSheet
        open={pickingWho}
        onOpenChange={setPickingWho}
        chosen={destination}
        chosenDeck={deckId}
        onChoose={chooseRecipient}
      />
    </Screen>
  );
}

/**
 * One person you could send to.
 *
 * Picked is a tick on the brand green rather than a ring alone: a ring says
 * "this one is different" and a tick says "this one is chosen", and at 44px
 * with eight of them in a row only the second is legible at a glance.
 */
function Recipient({
  name,
  handle,
  picked,
  onPick,
}: {
  name: string;
  handle: string;
  picked: boolean;
  onPick: () => void;
}) {
  const who = personaFor(handle);

  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        'flex w-16 shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition-colors',
        picked ? 'bg-accent' : 'hover:bg-surface',
      )}
    >
      <span className="relative">
        {who ? (
          <AccountAvatar
            account={who}
            size={44}
            className={cn('ring-2', picked ? 'ring-[var(--brand-mint)]' : 'ring-transparent')}
          />
        ) : (
          <Avatar
            seed={handle}
            size={44}
            className={cn('ring-2', picked ? 'ring-[var(--brand-mint)]' : 'ring-transparent')}
          />
        )}
        <AnimatePresence>
          {picked ? (
            <motion.span
              key="tick"
              aria-hidden
              className="absolute -right-1 -bottom-1 grid size-[1.15rem] place-items-center rounded-full bg-brand text-primary-foreground ring-2 ring-background"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 540, damping: 24 }}
            >
              <Check className="size-3" strokeWidth={3.4} />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
      <span className="w-full truncate text-center text-[0.66rem] font-medium">{name}</span>
    </button>
  );
}

/** How far the thing being sent has to travel to land on the face. */
const TRAVEL = 188;

/**
 * Handing it over.
 *
 * A green tick is confirmation that a form submitted. What actually happened is
 * that a thing you owned is now somebody else's, so the screen says that: the
 * card crosses to their picture, shrinks into it, and the face takes it with a
 * ring going out on impact. The thing and the person are both on screen the
 * whole time, which a tick never manages.
 */
function Handover({
  item,
  asset,
  recipient,
  to,
  gone,
  wrap,
}: {
  item?: Collectible;
  asset?: Asset;
  recipient?: Account;
  to: string | null;
  gone: boolean;
  /** How far the wrapping has got, or absent for a bare send. */
  wrap?: WrapPhase;
}) {
  return (
    <div className="relative mx-auto h-36 w-[17rem]">
      {/* Them, waiting — and once they have it, the only thing left on the
          stage, so it takes the middle of it. */}
      <motion.div
        className="absolute top-1/2 right-0"
        style={{ y: '-50%' }}
        animate={{ x: gone ? -(TRAVEL / 2 + 6) : 0, y: '-50%' }}
        transition={{ duration: 0.5, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="relative grid size-[4.5rem] place-items-center">
          <AnimatePresence>
            {gone ? (
              <motion.span
                key="ring"
                aria-hidden
                className="absolute size-[4.5rem] rounded-full border-2 border-[var(--brand-mint)]"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: [0.8, 1, 2.1], opacity: [0, 0.8, 0] }}
                transition={{ duration: 0.9, delay: 0.6, times: [0, 0.3, 1], ease: 'easeOut' }}
              />
            ) : null}
          </AnimatePresence>

          <motion.span
            className="relative"
            animate={gone ? { scale: [1, 1.14, 1] } : { scale: 1 }}
            transition={{ duration: 0.5, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {recipient ? (
              <AccountAvatar account={recipient} size={72} />
            ) : (
              <Avatar seed={to ?? 'recipient'} size={72} />
            )}
          </motion.span>

          <AnimatePresence>
            {gone ? (
              <motion.span
                key="tick"
                aria-hidden
                className="absolute right-0 bottom-0 grid size-6 place-items-center rounded-full bg-brand text-primary-foreground ring-2 ring-background"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 22, delay: 0.68 }}
              >
                <Check className="size-3.5" strokeWidth={3.4} />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
      </motion.div>

      {/* The thing, crossing. Until it is sent it breathes where it is, so the
          screen is never still while the chain is thinking. */}
      <motion.div
        className="absolute top-1/2 left-0"
        style={{ y: '-50%' }}
        animate={
          gone
            ? { x: TRAVEL, y: '-50%', scale: 0.3, rotate: 7, opacity: [1, 1, 0] }
            : { x: 0, y: ['-50%', '-54%', '-50%'], scale: 1, rotate: 0, opacity: 1 }
        }
        transition={
          gone
            ? { duration: 0.78, times: [0, 0.75, 1], ease: [0.5, 0, 0.75, 0.4] }
            : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        {item && wrap ? (
          <GiftWrap item={item} phase={wrap} className="h-32 w-24" />
        ) : item ? (
          <span className="relative block size-24 overflow-hidden rounded-2xl shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9)]">
            <Image src={item.thumb} alt="" fill sizes="96px" className="object-cover" />
          </span>
        ) : asset ? (
          <AssetMark asset={asset} size={88} />
        ) : null}
      </motion.div>
    </div>
  );
}

/**
 * What is in there, instead of a picture of a picture.
 *
 * The row that opens the picker had an image icon in the box where a
 * collectible goes, which is the one place on this screen that could have been
 * showing the actual answer. It runs through the sets this deck holds, one
 * piece out of each, so the invitation is made of the thing being invited.
 *
 * One per set rather than one per card: a deck of a hundred and twenty would
 * otherwise take four minutes to say what it has, and a set is the unit
 * somebody thinks in anyway.
 *
 * Shown whole. A trading card cropped square loses its name and its numbers,
 * and the corners of a letterboxed picture are the box's corners rather than
 * the artwork's, so they are not rounded either. That rule lives in `Thumb`.
 */
function PickPreview() {
  const holdings = useHoldings();
  // The best thing in each set, which is what anybody would show you first.
  const faces = holdings
    .map((h) => [...h.owned].sort((a, b) => askingPrice(b) - askingPrice(a))[0])
    .filter(Boolean) as Collectible[];

  const [at, setAt] = useState(0);
  useEffect(() => {
    if (faces.length < 2) return;
    const id = window.setInterval(() => setAt((n) => (n + 1) % faces.length), 1900);
    return () => window.clearInterval(id);
  }, [faces.length]);

  if (!faces.length) {
    return (
      <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-background">
        <ImageIcon className="size-5 text-muted-foreground" />
      </span>
    );
  }

  const item = faces[at % faces.length];
  return (
    <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-background">
      <AnimatePresence mode="wait">
        <motion.span
          key={item.id}
          className="absolute inset-1 flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <Thumb
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="64px"
            radius="rounded-lg"
            className="size-full"
          />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
