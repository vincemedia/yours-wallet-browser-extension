'use client';

import { useState } from 'react';
import { ArrowLeftRight, Check, Scale } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Range } from '@/components/ui/range';
import { getCollectible } from '@/lib/data/collections';
import { askingPrice, usd } from '@/lib/data/market';
import { personaFor } from '@/lib/data/personas';
import { formatBsv, formatUsd } from '@/lib/format';
import { balanceOf, levelling, type Terms } from '@/lib/trade-terms';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Saying what it would take.
 *
 * Accept and decline are the two answers a trade screen usually offers, and
 * between them sits every deal that was nearly right. This is the third: move
 * a card into or out of either pile, put some BSV on whichever side is light,
 * and send it back.
 *
 * The slider rather than a text field, and the reason is the number it is
 * setting. A sweetener is not an amount somebody has in mind, it is the answer
 * to "how far apart are we" — and the one tap that matters is the button that
 * puts it exactly on level. Typing four decimal places to close a gap the app
 * already knows the size of is work it should be doing for you.
 *
 * Both pools are capped and led by what is already on the table. A counter is
 * an adjustment to a specific offer; a picker that opens on a hundred and
 * twenty cards is a picker that has forgotten what it is for.
 */

/** How much of each side's shelf to offer up. */
const POOL = 12;
/** The most anybody can put on top, either way. */
const MAX_SWEETENER = 2;

export function CounterSheet({
  open,
  onOpenChange,
  terms,
  counterpartyHandle,
  counterparty,
  onSend,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  terms: Terms;
  counterpartyHandle: string;
  counterparty: string;
  onSend: (next: Terms & { note?: string }) => void;
}) {
  const me = useAccount();
  const [theirs, setTheirs] = useState<string[]>(terms.theirs);
  const [yours, setYours] = useState<string[]>(terms.yours);
  const [sweetener, setSweetener] = useState(terms.sweetener);
  const [note, setNote] = useState('');

  const them = personaFor(counterpartyHandle);

  // What each side could add, led by what is already in. Nearest in value to
  // the pile they would be joining, so the suggestions are plausible swaps
  // rather than whatever minted first.
  const theirPool = pool(them?.owns ?? [], theirs, yours);
  const yourPool = pool([...me.ownedIds], yours, theirs);

  const next: Terms = { theirs, yours, sweetener };
  const balance = balanceOf(next);
  const level = levelling(next);
  const even = Math.abs(balance) < 0.0005;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Counter"
      description={`Back to ${counterparty} with what it would take`}
    >
      <div className="flex flex-col gap-5 px-4 pb-6">
        {/* What is on the table, as two rows you can edit in place. */}
        <Side
          label={`${counterparty} gives`}
          picked={theirs}
          pool={theirPool}
          onToggle={(id) => setTheirs(toggle(theirs, id))}
        />
        <Side label="You give" picked={yours} pool={yourPool} onToggle={(id) => setYours(toggle(yours, id))} />

        {/* The gap, and the one control that closes it. */}
        <section className="flex flex-col gap-3 rounded-[1.4rem] bg-surface p-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              On top
            </span>
            <span className="text-[0.78rem] font-semibold tabular-nums">
              {sweetener === 0 ? (
                <span className="text-muted-foreground">Nothing either way</span>
              ) : sweetener > 0 ? (
                <>
                  {counterparty} adds <span className="text-positive">{formatBsv(sweetener)} BSV</span>
                </>
              ) : (
                <>
                  You add <span className="text-foreground">{formatBsv(Math.abs(sweetener))} BSV</span>
                </>
              )}
            </span>
          </div>

          <Range
            label="Sweetener"
            min={-MAX_SWEETENER}
            max={MAX_SWEETENER}
            step={0.0025}
            value={sweetener}
            onChange={setSweetener}
          />

          <div className="flex items-center justify-between gap-3">
            <p
              className={cn(
                'text-[0.76rem] font-semibold tabular-nums',
                even ? 'text-muted-foreground' : balance > 0 ? 'text-positive' : 'text-destructive',
              )}
            >
              {even
                ? 'Level'
                : `${formatUsd(usd(Math.abs(balance)))} ${balance > 0 ? 'in your favour' : 'against you'}`}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="h-9 rounded-full"
              disabled={even}
              onClick={() => setSweetener(clamp(level))}
            >
              <Scale className="size-3.5" />
              Even it up
            </Button>
          </div>
        </section>

        <input
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 90))}
          placeholder="Say why, in a line (optional)"
          className="h-12 w-full rounded-2xl bg-surface px-4 text-[0.92rem] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />

        <Button
          variant="brand"
          size="xl"
          className="w-full"
          disabled={!theirs.length && !yours.length}
          onClick={() => {
            onSend({ ...next, note: note.trim() || undefined });
            onOpenChange(false);
          }}
        >
          <ArrowLeftRight className="size-4" />
          Send it back
        </Button>
      </div>
    </BottomSheet>
  );
}

/** One pile, with what could join it underneath. */
function Side({
  label,
  picked,
  pool,
  onToggle,
}: {
  label: string;
  picked: string[];
  pool: Collectible[];
  onToggle: (id: string) => void;
}) {
  const chosen = new Set(picked);
  const value = pool.filter((i) => chosen.has(i.id)).reduce((sum, i) => sum + askingPrice(i), 0);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h3 className="text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">{label}</h3>
        <p className="text-[0.74rem] font-semibold tabular-nums">
          {picked.length ? formatBsv(value) : '—'}
          {picked.length ? <span className="ml-1 font-normal text-muted-foreground">BSV</span> : null}
        </p>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {pool.map((item) => {
          const on = chosen.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(item.id)}
              className={cn(
                'relative w-[4.2rem] shrink-0 rounded-xl p-1 transition-[background-color,transform] duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-95',
                on ? 'bg-brand' : 'bg-surface hover:bg-secondary',
              )}
            >
              <Thumb
                src={item.thumb}
                width={item.width}
                height={item.height}
                sizes="68px"
                radius="rounded-lg"
                className="aspect-square w-full bg-background"
              />
              <span
                className={cn(
                  'mt-1 block truncate text-[0.6rem] font-semibold',
                  on ? 'text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                {formatBsv(askingPrice(item))}
              </span>
              {on ? (
                <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-background text-brand-ink ring-2 ring-brand">
                  <Check className="size-2.5" strokeWidth={4} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- helpers */

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

const clamp = (n: number) => Math.max(-MAX_SWEETENER, Math.min(MAX_SWEETENER, n));

/**
 * What a side could put in: everything already in, then the nearest in value
 * to what the other side is giving, which is what a trade is reaching for.
 */
function pool(owns: Iterable<string>, picked: string[], against: string[]): Collectible[] {
  const inPile = picked.map(getCollectible).filter(Boolean) as Collectible[];
  const target =
    (against.map(getCollectible).filter(Boolean) as Collectible[]).reduce((sum, i) => sum + askingPrice(i), 0) ||
    inPile.reduce((sum, i) => sum + askingPrice(i), 0);

  const chosen = new Set(picked);
  const rest = ([...owns].map(getCollectible).filter(Boolean) as Collectible[])
    .filter((i) => !chosen.has(i.id))
    .sort((a, b) => Math.abs(askingPrice(a) - target) - Math.abs(askingPrice(b) - target))
    .slice(0, POOL);

  return [...inPile, ...rest];
}
