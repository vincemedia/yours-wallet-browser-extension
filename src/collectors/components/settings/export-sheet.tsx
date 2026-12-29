'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Download, FileSpreadsheet, FileText, Loader2, Table2 } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { activityFor } from '@/lib/data/activity';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import {
  fileName,
  FORMATS,
  holdings,
  ledger,
  NOW,
  periodRange,
  PERIODS,
  rangeLabel,
  summarise,
  writeExport,
  type DeckFeed,
  type ExportFormat,
  type ExportPeriod,
} from '@/lib/export-ledger';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * The year, in a file.
 *
 * Anybody who sells owes somebody an account of it, and the wallet is the only
 * thing that knows what was paid. Three choices and a button: which decks,
 * which period, which format.
 *
 * Both halves in one table. A swap moves a card out, a card in and some BSV to
 * settle the difference, and an export that files those in separate documents
 * has handed the reconciling back to the person it was supposed to help.
 *
 * The count under the button is the point of the preview. An export that
 * produces an empty file is a minute of somebody's life and a support
 * question, and the only way to avoid it is to say what is in there before
 * they press it.
 */

const ICONS: Record<ExportFormat, typeof Table2> = {
  csv: Table2,
  xlsx: FileSpreadsheet,
  pdf: FileText,
};

export function ExportSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const account = useAccount();
  const decks = useLiveAccounts();
  const log = useApp((s) => s.log);

  const [scope, setScope] = useState<'deck' | 'all'>('deck');
  const [period, setPeriod] = useState<ExportPeriod>('year');
  const [custom, setCustom] = useState({
    from: `${NOW.getUTCFullYear()}-01-01`,
    to: `${NOW.getUTCFullYear()}-12-31`,
  });
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [busy, setBusy] = useState(false);

  const chosen = scope === 'all' ? decks : decks.filter((d) => d.id === account.id);
  const range = periodRange(period, custom);

  // The seeded history plus whatever this session did, the same merge the
  // Activity screen does — an export that disagrees with the screen it was
  // opened from is the first thing anybody notices.
  const feeds: DeckFeed[] = chosen.map((deck) => ({
    deck: deck.name,
    entries: [...log.filter((e) => e.accountId === deck.id), ...activityFor(deck.id)],
    owned: [...deck.ownedIds],
  }));

  const rows = ledger(feeds, range);
  const held = holdings(feeds);
  const summary = summarise(feeds, range);
  const realised = summary.reduce((sum, s) => sum + s.realised, 0);
  const unrealised = summary.reduce((sum, s) => sum + s.unrealised, 0);

  async function run() {
    setBusy(true);
    try {
      const name = fileName(
        scope === 'all' ? 'all-decks' : account.name.toLowerCase().replace(/\s+/g, '-'),
        range,
        format,
      );
      await writeExport({ ledger: rows, holdings: held, summary }, format, {
        name,
        title: scope === 'all' ? 'All decks' : account.name,
        period: rangeLabel(range),
      });
      toast.success('Exported', { description: name });
      onOpenChange(false);
    } catch {
      toast.error('That did not write', {
        description: 'Try CSV, which needs nothing but the browser.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Export for the books"
      description="Movements and cost basis, cash and collectibles together"
    >
      <div className="flex flex-col gap-5 px-4 pb-6">
        {/* Which decks. A collector with three of them has three sets of
            books or one, and that is their call rather than ours. */}
        <section className="flex flex-col gap-2">
          <Label>Decks</Label>
          <div className="flex gap-1.5 rounded-full bg-surface p-1">
            <Pick on={scope === 'deck'} onSelect={() => setScope('deck')}>
              <AccountAvatar account={account} size={18} />
              {account.name}
            </Pick>
            <Pick on={scope === 'all'} onSelect={() => setScope('all')}>
              All {decks.length}
            </Pick>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <Label>Period</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={cn(
                  'rounded-full py-2 text-[0.8rem] font-semibold transition-colors',
                  period === p.id
                    ? 'bg-brand text-primary-foreground'
                    : 'bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          {period === 'custom' ? (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={custom.from}
                onChange={(e) => setCustom({ ...custom, from: e.target.value })}
                className="h-11 min-w-0 flex-1 rounded-2xl bg-surface px-3.5 text-[0.88rem] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
              <span className="text-[0.8rem] text-muted-foreground">to</span>
              <input
                type="date"
                value={custom.to}
                onChange={(e) => setCustom({ ...custom, to: e.target.value })}
                className="h-11 min-w-0 flex-1 rounded-2xl bg-surface px-3.5 text-[0.88rem] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </div>
          ) : null}
        </section>

        <section className="flex flex-col gap-2">
          <Label>Format</Label>
          <div className="grid grid-cols-3 gap-1.5">
            {FORMATS.map((f) => {
              const Icon = ICONS[f.id];
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={format === f.id}
                  onClick={() => setFormat(f.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-2xl py-3 text-[0.78rem] font-semibold transition-colors',
                    format === f.id
                      ? 'bg-brand text-primary-foreground'
                      : 'bg-surface text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" />
                  {f.label}
                </button>
              );
            })}
          </div>
          <p className="px-1 text-[0.72rem] text-pretty text-muted-foreground">
            {format === 'csv'
              ? 'One table of movements, which is what a bookkeeping tool wants.'
              : format === 'xlsx'
                ? 'Three sheets: the movements, what you still hold, and the totals.'
                : 'A statement to hand somebody: the totals, every movement, and what you still hold.'}
          </p>
        </section>

        {/* What is actually in it, before they press anything. */}
        <section className="flex flex-col gap-1.5 rounded-[1.4rem] bg-surface p-4">
          <Figure label="Movements" value={`${rows.length}`} hint={rangeLabel(range)} />
          <Figure
            label="Realised"
            value={`${formatBsv(realised)} BSV`}
            hint={formatUsd(usd(realised))}
            tone={toneOf(realised)}
          />
          {/* The count is a count, so the colour belongs on the figure under
              it: a green 139 reads as a gain of 139 of something. */}
          <Figure
            label="Still held"
            value={`${held.length}`}
            hint={`${formatBsv(unrealised)} BSV unrealised`}
            hintTone={toneOf(unrealised)}
          />
        </section>

        <Button variant="brand" size="xl" className="w-full" disabled={busy} onClick={run}>
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Writing
            </>
          ) : (
            <>
              <Download className="size-4" />
              Export {FORMATS.find((f) => f.id === format)?.label}
            </>
          )}
        </Button>

        <p className="px-1 text-center text-[0.72rem] leading-snug text-pretty text-muted-foreground">
          Prepared from the records on this device. Cost basis is what the wallet recorded when each one arrived. Not
          tax advice.
        </p>
      </div>
    </BottomSheet>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
      {children}
    </h3>
  );
}

function Pick({ on, onSelect, children }: { on: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onSelect}
      className={cn(
        'flex min-w-0 flex-1 items-center justify-center gap-2 truncate rounded-full px-3 py-2 text-[0.82rem] font-semibold transition-colors',
        on ? 'bg-brand text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

/** Nothing is neither a gain nor a loss, and a green zero says it is. */
function toneOf(n: number): 'up' | 'down' | undefined {
  return n > 0.00005 ? 'up' : n < -0.00005 ? 'down' : undefined;
}

function Figure({
  label,
  value,
  hint,
  tone,
  hintTone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: 'up' | 'down';
  hintTone?: 'up' | 'down';
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[0.8rem] text-muted-foreground">{label}</span>
      <span className="text-right">
        <span
          className={cn(
            'block text-[0.92rem] font-bold tabular-nums',
            tone === 'up' && 'text-positive',
            tone === 'down' && 'text-destructive',
          )}
        >
          {value}
        </span>
        <span
          className={cn(
            'block text-[0.7rem] text-muted-foreground tabular-nums',
            hintTone === 'up' && 'text-positive',
            hintTone === 'down' && 'text-destructive',
          )}
        >
          {hint}
        </span>
      </span>
    </div>
  );
}
