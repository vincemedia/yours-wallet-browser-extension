'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from '@/navigation';
import { toast } from 'sonner';
import { ArrowDownUp, ChevronDown, Info } from 'lucide-react';
import { AnimatedNumber } from '@/components/animated-number';
import { AssetMark } from '@/components/coins/asset-mark';
import { AssetSheet } from '@/components/send/asset-sheet';
import { Screen } from '@/components/shell/screen';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { formatToken, formatUsd } from '@/lib/format';
import { amountError, roundAmount, displayAmount } from '@/lib/demo-amount';
import { SPREAD, spreadOn } from '@/lib/data/swap';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/** Shares of the balance going in. */
const PRESETS = [
  { label: '25%', share: 0.25 },
  { label: '50%', share: 0.5 },
  { label: 'All', share: 1 },
] as const;

/**
 * Turning one coin into another, and topping up with dollars.
 *
 * The one screen in the app where Yours is visibly the counterparty rather
 * than the venue: there is a spread, it is a quarter of a percent each way,
 * and it is a line in the breakdown rather than a worse rate quietly quoted.
 * A wallet that hides its spread inside the number is a wallet you check
 * against a chart, and then stop using.
 *
 * Which is also why the mid-market rate is on screen next to what you get. The
 * two numbers together are the whole argument: this is the real rate, this is
 * what we take, and that is the end of it.
 */
export default function SwapPage() {
  return (
    <Suspense fallback={null}>
      <Swap />
    </Suspense>
  );
}

function Swap() {
  const params = useSearchParams();
  const account = useAccount();
  const convert = useApp((s) => s.convert);

  // Arriving from "not enough BSV" should already be pointed at BSV.
  const wanted = params.get('to') ?? 'bsv';
  const [fromId, setFromId] = useState(
    () => account.assets.find((a) => a.id !== wanted && a.balance > 0)?.id ?? 'free',
  );
  const [toId, setToId] = useState(wanted);
  const [raw, setRaw] = useState('');
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [details, setDetails] = useState(false);
  const [explaining, setExplaining] = useState(false);

  const from = account.assets.find((a) => a.id === fromId) ?? account.assets[0];
  const to = account.assets.find((a) => a.id === toId) ?? account.assets[1];

  const error = amountError(raw, from.decimals);
  const amount = error ? 0 : Number(raw || 0) || 0;
  const grossUsd = amount * from.price;
  const { fee, net } = spreadOn(grossUsd);
  const received = roundAmount(net / to.price, to.decimals);
  const rate = from.price / to.price;
  const overdrawn = amount > roundAmount(from.balance, from.decimals);
  const ready = amount > 0 && received > 0 && !overdrawn && from.id !== to.id;

  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => field.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, []);

  function flip() {
    setRaw('');
    setFromId(to.id);
    setToId(from.id);
  }

  function pick(id: string) {
    if ((picking === 'from' && id !== from.id) || (picking === 'to' && id === from.id)) setRaw('');
    if (picking === 'from') {
      setFromId(id);
      if (id === toId) setToId(from.id);
    } else {
      setToId(id);
      if (id === fromId) setFromId(to.id);
    }
    setPicking(null);
  }

  function go() {
    if (!ready) return;
    convert(account.id, {
      fromId: from.id,
      toId: to.id,
      sold: amount,
      bought: received,
    });
    setRaw('');
    toast.success(`${formatToken(received, to.decimals)} ${to.ticker}`, {
      description: `Swapped from ${formatToken(amount, from.decimals)} ${from.ticker} · ${formatUsd(fee)} spread`,
    });
  }

  return (
    <Screen
      back="/coins"
      title="Swap"
      eyebrow={account.name}
      action={
        <Button variant="secondary" size="icon-xl" aria-label="How the rate works" onClick={() => setExplaining(true)}>
          <Info className="size-[1.15rem]" />
        </Button>
      }
    >
      <div className="flex flex-col gap-4 px-4 pt-2">
        <div className="relative flex flex-col gap-2">
          {/* what goes in */}
          <div className="rounded-[1.5rem] bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">You pay</p>
              <button
                type="button"
                onClick={() => setRaw(displayAmount(from.balance, from.decimals))}
                className={cn(
                  'text-[0.72rem] tabular-nums transition-colors hover:text-foreground',
                  overdrawn ? 'font-semibold text-destructive' : 'text-muted-foreground',
                )}
              >
                {formatToken(from.balance, from.decimals)} {from.ticker}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Picker asset={from} onSelect={() => setPicking('from')} />
              <input
                ref={field}
                value={raw}
                onChange={(e) => setRaw(e.target.value.replace(',', '.'))}
                inputMode="decimal"
                enterKeyHint="done"
                autoComplete="off"
                placeholder="0"
                aria-label={`Amount of ${from.ticker}`}
                className={cn(
                  'text-display min-w-0 flex-1 bg-transparent text-right text-[1.9rem] leading-none tabular-nums outline-none placeholder:text-muted-foreground/40',
                  overdrawn && 'text-destructive',
                )}
              />
            </div>
            <p className="mt-1.5 text-right text-[0.74rem] text-muted-foreground tabular-nums">{formatUsd(grossUsd)}</p>
          </div>

          {/* The hinge. Sits between the two cards because that is what it
              does to them, and it is the one control on this screen you can
              hit without reading anything. */}
          <button
            type="button"
            onClick={flip}
            aria-label="Swap the two coins round"
            className="group absolute top-1/2 left-1/2 z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-primary-foreground ring-4 ring-background transition-[filter] hover:brightness-110"
          >
            <ArrowDownUp className="size-[1.1rem] transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:rotate-180" />
          </button>

          {/* what comes out */}
          <div className="rounded-[1.5rem] bg-surface p-4">
            <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">You get</p>
            <div className="mt-3 flex items-center gap-3">
              <Picker asset={to} onSelect={() => setPicking('to')} />
              {/* Counted rather than swapped. The number on this side is
                  the answer to the number you are typing on the other, and a
                  figure that jumps between two unrelated values reads as two
                  different facts rather than one being converted. */}
              <p className="text-display min-w-0 flex-1 truncate text-right text-[1.9rem] leading-none tabular-nums">
                <AnimatedNumber value={received} duration={420} format={(n) => formatToken(n, to.decimals)} />
              </p>
            </div>
            <p className="mt-1.5 text-right text-[0.74rem] text-muted-foreground tabular-nums">{formatUsd(net)}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map(({ label, share }) => {
            const value = roundAmount(from.balance * share, from.decimals);
            const on = amount > 0 && Math.abs(amount - value) < 1e-9;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setRaw(displayAmount(value, from.decimals))}
                aria-pressed={on}
                className={cn(
                  'rounded-2xl py-2.5 text-[0.85rem] font-semibold transition-colors',
                  on ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset' : 'bg-surface hover:bg-secondary',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* One line, and the four steps behind it on request. */}
        <button
          type="button"
          aria-expanded={details}
          onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            setDetails((d) => !d);
          }}
          className="-mx-1 flex items-center gap-2 rounded-xl px-2 py-2 text-left text-[0.8rem] transition-colors hover:bg-secondary/60"
        >
          <span className="min-w-0 flex-1 truncate text-muted-foreground tabular-nums">
            1 {from.ticker} = {rate < 0.01 ? rate.toExponential(2) : rate.toFixed(4)} {to.ticker} · spread{' '}
            {(SPREAD * 100).toFixed(2)}%
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-base)]',
              details && 'rotate-180',
            )}
          />
        </button>
        <div
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
            details ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
          )}
          aria-hidden={!details}
        >
          <dl className="flex min-h-0 flex-col gap-2 overflow-hidden px-1 text-[0.82rem]">
            <Step op="" label={`${from.ticker} in`} value={formatUsd(grossUsd)} />
            <Step op="−" label="Spread to Yours" value={formatUsd(fee)} />
            <Step op="=" label="Converted" value={formatUsd(net)} />
            <Step
              op="→"
              label={`${to.name} you get`}
              value={`${formatToken(received, to.decimals)} ${to.ticker}`}
              strong
            />
          </dl>
        </div>

        <Button variant="brand" size="xl" className="w-full" disabled={!ready} onClick={go}>
          <ArrowDownUp className="size-4" />
          {error || (amount > 0 && received === 0)
            ? error || 'Below the smallest unit'
            : overdrawn
              ? `More ${from.ticker} than you hold`
              : amount > 0
                ? `Swap for ${formatToken(received, to.decimals)} ${to.ticker}`
                : 'Enter an amount'}
        </Button>
      </div>

      <AssetSheet
        open={picking != null}
        onOpenChange={(next) => !next && setPicking(null)}
        assets={account.assets}
        chosenId={picking === 'to' ? toId : fromId}
        onChoose={pick}
        title={picking === 'to' ? 'Swap into' : 'Swap out of'}
        description="Everything this deck holds."
      />

      <BottomSheet
        open={explaining}
        onOpenChange={setExplaining}
        title="The rate, and the spread"
        description="Where the money goes."
      >
        <p className="text-[0.88rem] leading-relaxed text-pretty">
          The rate above is the mid-market one, the number a chart would show you. Yours takes{' '}
          {(SPREAD * 100).toFixed(2)}% of what you convert, and that is the entire charge: no fee on top, no worse rate
          hidden inside the one you can see.
        </p>
        <p className="text-[0.88rem] leading-relaxed text-pretty text-muted-foreground">
          It is how the app pays for itself without taking a cut of your collection. Swapping cards, listing them and
          following people all stay free.
        </p>
        <Button variant="secondary" size="xl" className="w-full" onClick={() => setExplaining(false)}>
          Got it
        </Button>
      </BottomSheet>
    </Screen>
  );
}

function Picker({
  asset,
  onSelect,
}: {
  asset: { ticker: string; name: string } & Parameters<typeof AssetMark>[0]['asset'];
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex shrink-0 items-center gap-2 rounded-full bg-background py-1.5 pr-3 pl-1.5 transition-colors hover:bg-secondary"
    >
      <AssetMark asset={asset} size={30} />
      <span className="text-[0.92rem] font-bold">{asset.ticker}</span>
      <ChevronDown className="size-3.5 text-muted-foreground" />
    </button>
  );
}

function Step({ op, label, value, strong }: { op: string; label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-3 shrink-0 text-center text-muted-foreground">{op}</span>
      <dt className={cn('min-w-0 flex-1', !strong && 'text-muted-foreground')}>{label}</dt>
      <dd className={cn('tabular-nums', strong && 'font-bold')}>{value}</dd>
    </div>
  );
}
