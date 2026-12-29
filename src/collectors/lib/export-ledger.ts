import { getCollectible, getCollection } from '@/lib/data/collections';
import { askingPrice, costBasis, usd } from '@/lib/data/market';
import { rng } from '@/lib/rng';
import type { ActivityEntry, Collectible } from '@/lib/types';

/**
 * The year, as a file somebody else can read.
 *
 * Anybody who sells owes somebody an account of it, and a wallet that will not
 * tell you what you paid is a wallet you have to keep a spreadsheet beside.
 * This is the spreadsheet: every movement in the period, per deck or across
 * all of them, with the cost basis carried alongside so a gain is a column
 * rather than an afternoon.
 *
 * Built for both halves of what this app holds, which is the one thing a
 * generic transaction export gets wrong. Cash rows and collectible rows are
 * the same shape and sit in the same table, because a swap is both: a card
 * leaves, a card arrives, and BSV moves to settle the difference. Splitting
 * them into two files means reconciling them by hand.
 *
 * The ledger stays a single clean table, because that is the artefact a tool
 * on the other end wants. The workbook is where the holdings and the summary
 * live, because that is the artefact somebody is going to sort. The PDF in
 * `lib/export-pdf.ts` is the one for reading once.
 *
 * Nothing here is advice and the file says so. Cost basis in a prototype is
 * seeded, and a number that looks like a tax figure had better admit what it
 * is.
 */

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';
export type ExportPeriod = 'year' | 'last-year' | 'all' | 'custom';

/** The clock the rest of the data is generated against. */
export const NOW = new Date(Date.UTC(2026, 9, 14, 9, 0, 0));

export const PERIODS: { id: ExportPeriod; label: string }[] = [
  { id: 'year', label: `${NOW.getUTCFullYear()}` },
  { id: 'last-year', label: `${NOW.getUTCFullYear() - 1}` },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
];

export const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: 'csv', label: 'CSV' },
  { id: 'xlsx', label: 'Excel' },
  { id: 'pdf', label: 'PDF' },
];

/** yyyy-mm-dd, for date inputs. */
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export interface Range {
  from: string | null;
  to: string | null;
}

export function periodRange(period: ExportPeriod, custom: Range): Range {
  const y = NOW.getUTCFullYear();
  switch (period) {
    case 'year':
      // The whole year, not year to date. Anything this session does is
      // stamped with the real clock rather than the seeded one, and a range
      // that stops at the fabricated today quietly drops it.
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    case 'last-year':
      return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
    case 'all':
      return { from: null, to: null };
    case 'custom':
      return { from: custom.from || null, to: custom.to || null };
  }
}

export function rangeLabel(range: Range): string {
  if (!range.from && !range.to) return 'All time';
  return `${range.from ?? 'the start'} to ${range.to ?? isoDay(NOW)}`;
}

/* ------------------------------------------------------------- the rows */

/** One deck's feed, tagged with whose it is. */
export interface DeckFeed {
  deck: string;
  entries: ActivityEntry[];
  /** What it still holds, for the unrealised side. */
  owned: string[];
}

/** What each activity kind is called in an account, and which way it points. */
const EVENT: Record<string, { label: string; out: boolean }> = {
  mint: { label: 'Minted', out: false },
  buy: { label: 'Bought', out: false },
  sell: { label: 'Sold', out: true },
  'transfer-in': { label: 'Received', out: false },
  'transfer-out': { label: 'Sent', out: true },
  offer: { label: 'Offer', out: false },
  listing: { label: 'Listed', out: false },
  redeem: { label: 'Redeemed', out: true },
  burn: { label: 'Burned', out: true },
  swap: { label: 'Swapped', out: false },
  send: { label: 'Sent', out: true },
  receive: { label: 'Received', out: false },
};

export const COLUMNS = [
  'Date',
  'Deck',
  'Event',
  'What',
  'Set',
  'Asset',
  'Amount',
  'Value (BSV)',
  'Value (USD)',
  'Cost basis (BSV)',
  'Gain (BSV)',
  'Counterparty',
  'Note',
  'Reference',
] as const;

export type Row = (string | number)[];

const day = (iso: string) => iso.slice(0, 10);
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/** Everything in the period, newest first, as flat rows. */
export function ledger(feeds: DeckFeed[], range: Range): Row[] {
  const rows: { at: string; row: Row }[] = [];

  for (const { deck, entries } of feeds) {
    for (const entry of entries) {
      const on = day(entry.at);
      if (range.from && on < range.from) continue;
      if (range.to && on > range.to) continue;

      const event = EVENT[entry.kind] ?? { label: entry.kind, out: false };
      const item = entry.collectibleId ? getCollectible(entry.collectibleId) : undefined;
      const set = item ? getCollection(item.collection)?.name : undefined;

      // Money either way, in the units it moved in.
      const amount = entry.amount ?? 0;
      const bsv = entry.assetId && entry.assetId !== 'bsv' ? 0 : amount;
      const dollars = entry.usd ?? (bsv ? usd(bsv) : 0);

      // A disposal is where a gain happens. What it cost is what the basis
      // says; what it fetched is what moved, and where nothing moved the
      // proceeds are what it was worth on the day.
      const basis = item && event.out ? costBasis(item) : 0;
      const proceeds = item && event.out ? bsv || askingPrice(item) : 0;

      // A cash movement has no name of its own, and a statement line that
      // says only "Sent" is a line somebody has to come back and ask about.
      // The PDF only carries the BSV column, so a token moving needs its
      // amount here or it prints as an empty row.
      const moved = entry.assetId && amount ? `${round(amount)} ${entry.assetId.toUpperCase()}` : '';

      rows.push({
        at: entry.at,
        row: [
          on,
          deck,
          event.label,
          item ? item.name : (entry.note ?? moved),
          set ?? '',
          entry.assetId ? entry.assetId.toUpperCase() : '',
          amount ? round(amount) : '',
          bsv ? round(bsv) : '',
          dollars ? Math.round(dollars * 100) / 100 : '',
          basis ? round(basis) : '',
          basis ? round(proceeds - basis) : '',
          entry.counterparty ?? '',
          item ? (entry.note ?? '') : '',
          entry.id,
        ],
      });
    }
  }

  return rows.sort((a, b) => b.at.localeCompare(a.at)).map((r) => r.row);
}

export const HOLDING_COLUMNS = [
  'Deck',
  'Collectible',
  'Set',
  'Acquired',
  'Cost basis (BSV)',
  'Value now (BSV)',
  'Unrealised (BSV)',
  'Cost basis (USD)',
  'Value now (USD)',
] as const;

/**
 * What is still held, and what it cost.
 *
 * The other half of an account. A year of disposals tells somebody what you
 * realised; this tells them what you are carrying, which is the number every
 * conversation about a collection starts with.
 */
export function holdings(feeds: DeckFeed[]): Row[] {
  const rows: Row[] = [];

  for (const { deck, entries, owned } of feeds) {
    // When each one arrived, where the feed knows. A seeded date otherwise:
    // every collectible in this prototype was acquired at some point, and a
    // blank in that column reads as an error rather than as a gap.
    const arrived = new Map<string, string>();
    for (const entry of entries) {
      if (!entry.collectibleId) continue;
      if (EVENT[entry.kind]?.out) continue;
      const seen = arrived.get(entry.collectibleId);
      if (!seen || entry.at < seen) arrived.set(entry.collectibleId, entry.at);
    }

    for (const id of owned) {
      const item = getCollectible(id);
      if (!item) continue;
      const basis = costBasis(item);
      const now = askingPrice(item);
      rows.push([
        deck,
        item.name,
        getCollection(item.collection)?.name ?? item.collection,
        day(arrived.get(id) ?? seededArrival(item)),
        round(basis),
        round(now),
        round(now - basis),
        Math.round(usd(basis) * 100) / 100,
        Math.round(usd(now) * 100) / 100,
      ]);
    }
  }

  return rows;
}

/** A stable acquisition date for something the feed never mentions. */
function seededArrival(item: Collectible): string {
  const r = rng(`acquired:${item.id}`);
  return new Date(NOW.getTime() - r.range(40, 900) * 86_400_000).toISOString();
}

export const SUMMARY_COLUMNS = [
  'Deck',
  'Disposals',
  'Proceeds (BSV)',
  'Realised (BSV)',
  'Held',
  'Cost basis (BSV)',
  'Value now (BSV)',
  'Unrealised (BSV)',
] as const;

export interface Summary {
  deck: string;
  disposals: number;
  proceeds: number;
  realised: number;
  held: number;
  basis: number;
  value: number;
  unrealised: number;
}

/** Per deck, and the shape the footer of a statement wants. */
export function summarise(feeds: DeckFeed[], range: Range): Summary[] {
  return feeds.map(({ deck, entries, owned }) => {
    let disposals = 0;
    let proceeds = 0;
    let realised = 0;

    for (const entry of entries) {
      const on = day(entry.at);
      if (range.from && on < range.from) continue;
      if (range.to && on > range.to) continue;
      const event = EVENT[entry.kind];
      if (!event?.out || !entry.collectibleId) continue;
      const item = getCollectible(entry.collectibleId);
      if (!item) continue;
      const got = entry.amount ?? askingPrice(item);
      disposals += 1;
      proceeds += got;
      realised += got - costBasis(item);
    }

    let basis = 0;
    let value = 0;
    for (const id of owned) {
      const item = getCollectible(id);
      if (!item) continue;
      basis += costBasis(item);
      value += askingPrice(item);
    }

    return {
      deck,
      disposals,
      proceeds: round(proceeds),
      realised: round(realised),
      held: owned.length,
      basis: round(basis),
      value: round(value),
      unrealised: round(value - basis),
    };
  });
}

/* ------------------------------------------------------------ the files */

export const fileName = (scope: string, range: Range, format: ExportFormat) =>
  `yours-${scope}-${range.from ?? 'start'}-to-${range.to ?? isoDay(NOW)}.${format}`;

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(rows: Row[], columns: readonly string[]): string {
  return [columns, ...rows].map((r) => r.map(cell).join(',')).join('\n');
}

export async function writeExport(
  data: { ledger: Row[]; holdings: Row[]; summary: Summary[] },
  format: ExportFormat,
  opts: { name: string; title: string; period: string },
) {
  if (format === 'csv') {
    // The ledger alone, and deliberately: a CSV with three tables stacked in
    // it is a file every parser on the other end has to be told about.
    const csv = toCsv(data.ledger, COLUMNS);
    save(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), opts.name);
    return;
  }

  if (format === 'xlsx') {
    const { default: writeXlsxFile } = await import('write-excel-file/browser');
    // One sheet per thing an accountant asks for, which is the whole reason
    // this format exists beside the CSV: the ledger is what happened, the
    // holdings are what is left, and the summary is the sentence at the top of
    // the email they are about to send.
    const sheet = (columns: readonly string[], rows: Row[]) => [
      columns.map((c) => ({ value: c, fontWeight: 'bold' as const })),
      ...rows.map((r) =>
        r.map((v) => (typeof v === 'number' ? { value: v, type: Number } : { value: String(v), type: String })),
      ),
    ];

    const summaryRows: Row[] = data.summary.map((s) => [
      s.deck,
      s.disposals,
      s.proceeds,
      s.realised,
      s.held,
      s.basis,
      s.value,
      s.unrealised,
    ]);

    await writeXlsxFile([
      { sheet: 'Ledger', data: sheet(COLUMNS, data.ledger), stickyRowsCount: 1 },
      {
        sheet: 'Holdings',
        data: sheet(HOLDING_COLUMNS, data.holdings),
        stickyRowsCount: 1,
      },
      {
        sheet: 'Summary',
        data: sheet(SUMMARY_COLUMNS, summaryRows),
        stickyRowsCount: 1,
      },
    ] as never).toFile(opts.name);
    return;
  }

  // The statement is a document rather than a dump, and lives in a file of
  // its own because it is as much work as everything above it put together.
  const { writeStatement } = await import('@/lib/export-pdf');
  await writeStatement(data, opts);
}
