import type { jsPDF } from 'jspdf';
import { usd } from '@/lib/data/market';
import { INK, loadBrand, type Brand, type Rgb } from '@/lib/pdf-brand';
import type { Row, Summary } from '@/lib/export-ledger';

/**
 * The statement.
 *
 * The CSV is for a machine and the workbook is for somebody who is going to
 * sort it. This one is for a person reading it once — an accountant, a partner,
 * the version of you in eighteen months trying to remember what happened — and
 * that is a different artefact. So it gets a cover with the figures on it, the
 * movements set as a table rather than dumped as one, and what is still held,
 * which the PDF never used to carry at all.
 *
 * Set like the printed seed card, because those are the two things this app
 * puts on paper and they should look like they came out of the same house:
 * white stock, near-black ink, the green used for structure rather than
 * decoration, uppercase letterspaced labels, figures in panels, and one box
 * with a border round it holding the sentence you have to read.
 *
 * Nothing is sent anywhere to make it. The face and the mark are fetched from
 * this origin and drawn in the page.
 */

const M = 40;
/** Where the body stops so the footer has air of its own. */
const FOOT = 44;
/** A4 landscape at 72dpi, which is what jsPDF hands back in points. */
const SHEET = 842;

type Align = 'left' | 'right';

interface Col {
  label: string;
  /** Index into the row. */
  at: number;
  w: number;
  align?: Align;
  /** Decimal places, when the cell holds a number. */
  dp?: number;
  /** Green when positive, red when negative. */
  tone?: boolean;
}

export interface StatementData {
  ledger: Row[];
  holdings: Row[];
  summary: Summary[];
}

export interface StatementOpts {
  name: string;
  title: string;
  period: string;
  /** yyyy-mm-dd. Passed in so the document is deterministic. */
  prepared?: string;
}

export async function writeStatement(data: StatementData, opts: StatementOpts) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
    orientation: 'landscape',
    compress: true,
  });
  const brand = await loadBrand(doc);
  const page = new Page(doc, brand);
  const prepared = opts.prepared ?? new Date().toISOString().slice(0, 10);
  const multi = data.summary.length > 1;

  cover(page, data, opts, multi);

  if (data.ledger.length) {
    table(page, {
      title: 'Movements',
      note: `${data.ledger.length} in ${opts.period}, newest first`,
      columns: movementColumns(multi, page.content),
      rows: data.ledger,
      fresh: true,
    });
  }

  if (data.holdings.length) {
    table(page, {
      title: 'Still held',
      note: 'What each one cost, and what the set is asking for it today',
      columns: holdingColumns(multi, page.content),
      rows: data.holdings,
      fresh: true,
    });
  }

  footers(page, opts, prepared);
  doc.save(opts.name);
}

/* ------------------------------------------------------------ the surface */

/**
 * The sheet, and where the pen is on it.
 *
 * Everything draws through this rather than touching jsPDF directly, so a
 * colour or a weight is set in one place and a page break is one call that
 * cannot forget the running head.
 */
class Page {
  readonly W: number;
  readonly H: number;
  readonly content: number;
  y = M;
  /** Named on every page after the first. Set by whatever is being drawn. */
  running = '';

  constructor(
    readonly doc: jsPDF,
    readonly brand: Brand,
  ) {
    this.W = doc.internal.pageSize.getWidth();
    this.H = doc.internal.pageSize.getHeight();
    this.content = this.W - M * 2;
  }

  /** The brand rule along the very top edge. */
  edge() {
    this.fill(INK.green);
    this.doc.rect(0, 0, this.W, 3.5, 'F');
  }

  next() {
    this.doc.addPage();
    this.edge();
    this.y = M;
    this.head();
  }

  /** Room for a band this tall, or a fresh page. */
  room(height: number) {
    if (this.y + height > this.H - FOOT) this.next();
  }

  private head() {
    if (!this.running) return;
    const { doc, brand } = this;
    if (brand.logo) {
      const w = 52;
      doc.addImage(brand.logo.data, 'PNG', M, this.y - 5, w, w / brand.logo.ratio, undefined, 'FAST');
    }
    this.label(this.running, this.W - M, this.y + 6, {
      colour: INK.faint,
      size: 7.4,
      align: 'right',
    });
    this.line(this.y + 15);
    this.y += 32;
  }

  /* ----------------------------------------------------------- the pen */

  ink(rgb: Rgb) {
    this.doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  }

  fill(rgb: Rgb) {
    this.doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  }

  stroke(rgb: Rgb) {
    this.doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  }

  line(y: number, colour: Rgb = INK.line, width = 0.6) {
    this.stroke(colour);
    this.doc.setLineWidth(width);
    this.doc.line(M, y, this.W - M, y);
  }

  /**
   * A small uppercase label, letterspaced the way the card sets them.
   *
   * Right alignment is done by measuring and drawing from the left, because
   * jsPDF adds character spacing after it has measured for alignment — a
   * right-aligned label with `charSpace` on overhangs by exactly the spacing
   * it added.
   */
  label(
    text: string,
    x: number,
    y: number,
    {
      colour = INK.faint,
      size = 7,
      align = 'left',
      space = 0.7,
    }: { colour?: Rgb; size?: number; align?: Align; space?: number } = {},
  ) {
    const { doc, brand } = this;
    const upper = brand.text(text.toUpperCase());
    brand.font(600);
    doc.setFontSize(size);
    this.ink(colour);
    doc.setCharSpace(space);
    const at = align === 'right' ? x - doc.getTextWidth(upper) - space * upper.length : x;
    doc.text(upper, at, y);
    doc.setCharSpace(0);
  }

  /** As much of a string as fits, with an ellipsis where it was cut. */
  fit(text: string, width: number): string {
    const { doc, brand } = this;
    const value = brand.text(text);
    if (doc.getTextWidth(value) <= width) return value;
    const tail = brand.text('…');
    let cut = value;
    while (cut.length > 1 && doc.getTextWidth(cut + tail) > width) {
      cut = cut.slice(0, -1);
    }
    return cut.trimEnd() + tail;
  }
}

/* -------------------------------------------------------------- the cover */

function cover(page: Page, data: StatementData, opts: StatementOpts, multi: boolean) {
  const { doc, brand } = page;
  page.edge();
  page.y = M + 10;

  if (brand.logo) {
    const w = 104;
    doc.addImage(brand.logo.data, 'PNG', M, page.y, w, w / brand.logo.ratio, undefined, 'FAST');
  }

  // The eyebrow sits on the mark's own line, hard right, which is where every
  // statement anybody has ever been sent puts the word.
  page.label('Statement', page.W - M, page.y + 15, {
    colour: INK.green,
    size: 8.4,
    align: 'right',
  });
  brand.font(400);
  doc.setFontSize(9);
  page.ink(INK.soft);
  doc.text(brand.text(opts.period), page.W - M, page.y + 30, { align: 'right' });

  page.y += 82;

  brand.font(800);
  doc.setFontSize(30);
  page.ink(INK.text);
  doc.text(page.fit(opts.title, page.content), M, page.y);

  page.y += 17;
  brand.font(400);
  doc.setFontSize(9.5);
  page.ink(INK.soft);
  doc.text(
    brand.text(
      'Every movement in the period with its cost basis. Cash and collectibles in one account, because a swap is both.',
    ),
    M,
    page.y,
  );

  page.y += 32;
  figures(page, data, opts);

  page.y += 34;
  if (multi) {
    table(page, {
      title: 'Per deck',
      columns: summaryColumns(page.content),
      rows: data.summary.map((s) => [
        s.deck,
        s.disposals,
        s.proceeds,
        s.realised,
        s.held,
        s.basis,
        s.value,
        s.unrealised,
      ]),
    });
    page.y += 22;
  }

  note(page);
}

/** The four numbers the whole document is about, in panels. */
function figures(page: Page, data: StatementData, opts: StatementOpts) {
  const { doc, brand } = page;
  const realised = data.summary.reduce((n, s) => n + s.realised, 0);
  const unrealised = data.summary.reduce((n, s) => n + s.unrealised, 0);
  const held = data.summary.reduce((n, s) => n + s.held, 0);
  const basis = data.summary.reduce((n, s) => n + s.basis, 0);

  const cells: { label: string; value: string; hint: string; tone?: number }[] = [
    {
      label: 'Movements',
      value: String(data.ledger.length),
      hint: opts.period,
    },
    {
      label: 'Realised',
      value: `${realised.toFixed(4)} BSV`,
      hint: money(usd(realised)),
      tone: realised,
    },
    {
      label: 'Still held',
      value: String(held),
      hint: `${basis.toFixed(4)} BSV at cost`,
    },
    {
      label: 'Unrealised',
      value: `${unrealised.toFixed(4)} BSV`,
      hint: money(usd(unrealised)),
      tone: unrealised,
    },
  ];

  const gap = 12;
  const w = (page.content - gap * (cells.length - 1)) / cells.length;
  const h = 80;

  cells.forEach((cell, i) => {
    const x = M + i * (w + gap);
    page.fill(INK.panel);
    doc.roundedRect(x, page.y, w, h, 10, 10, 'F');
    page.label(cell.label, x + 16, page.y + 22);

    brand.font(800);
    doc.setFontSize(20);
    page.ink(cell.tone === undefined ? INK.text : toneOf(cell.tone));
    doc.text(page.fit(cell.value, w - 32), x + 16, page.y + 50);

    brand.font(400);
    doc.setFontSize(8);
    page.ink(INK.soft);
    doc.text(page.fit(cell.hint, w - 32), x + 16, page.y + 66);
  });

  page.y += h;
}

/**
 * The one box with a border round it.
 *
 * The same device the seed card uses for the sentence that matters, and for
 * the same reason: a document full of figures that look like tax figures has
 * to say what they actually are somewhere nobody can skim past.
 */
function note(page: Page) {
  const { doc, brand } = page;
  const lines = [
    'Cost basis is what this wallet recorded when each collectible arrived. Value now is what the set is asking for it today.',
    'A gain is shown where something left: what it fetched, less what it cost. Where nothing was paid, the asking price on the day stands in.',
    'Prepared from the records on this device. Nothing here is tax advice.',
  ];
  const h = 32 + lines.length * 12;
  page.room(h);

  page.stroke(INK.text);
  doc.setLineWidth(1);
  doc.roundedRect(M, page.y, page.content, h, 6, 6, 'S');

  page.label('How to read this', M + 14, page.y + 20, {
    colour: INK.text,
    size: 7.4,
  });
  brand.font(400);
  doc.setFontSize(8);
  page.ink(INK.soft);
  lines.forEach((line, i) => {
    doc.text(page.fit(line, page.content - 28), M + 14, page.y + 36 + i * 12);
  });
  page.y += h;
}

/* ------------------------------------------------------------- the tables */

function table(
  page: Page,
  {
    title,
    note: subtitle,
    columns,
    rows,
    fresh = false,
  }: {
    title: string;
    note?: string;
    columns: Col[];
    rows: Row[];
    /** Start on a page of its own, and name the running head after it. */
    fresh?: boolean;
  },
) {
  const { doc, brand } = page;
  const ROW = 16.5;

  if (fresh) {
    page.running = title;
    page.next();
  }
  page.room(72);

  brand.font(800);
  doc.setFontSize(13);
  page.ink(INK.text);
  doc.text(brand.text(title), M, page.y);
  if (subtitle) {
    brand.font(400);
    doc.setFontSize(8.5);
    page.ink(INK.soft);
    doc.text(page.fit(subtitle, page.content), M, page.y + 13);
  }
  page.y += subtitle ? 32 : 20;

  const header = () => {
    let x = M;
    for (const col of columns) {
      page.label(col.label, col.align === 'right' ? x + col.w - 4 : x, page.y, {
        size: 6.8,
        align: col.align,
      });
      x += col.w;
    }
    page.line(page.y + 6, INK.rule, 1);
    page.y += 17;
  };

  header();

  rows.forEach((row, i) => {
    if (page.y + ROW > page.H - FOOT) {
      page.next();
      header();
    }
    // Banding rather than rules between rows. A table of hairlines reads as a
    // form; a table of alternating grounds reads as a statement.
    if (i % 2 === 1) {
      page.fill(INK.zebra);
      doc.rect(M, page.y - 10.5, page.content, ROW, 'F');
    }

    let x = M;
    for (const col of columns) {
      const raw = row[col.at];
      // A figure that rounds to nothing is nothing. Without this a loss of
      // five hundred-thousandths of a coin prints as a red "-0.0000", which
      // is a minus sign in front of zero and a question in somebody's email.
      const num = typeof raw === 'number' && col.dp !== undefined && Math.abs(raw) < 0.5 * 10 ** -col.dp ? 0 : raw;
      const value =
        typeof num === 'number' ? (col.dp === undefined ? String(num) : num.toFixed(col.dp)) : String(num ?? '');

      if (value) {
        brand.font(400);
        doc.setFontSize(8.6);
        page.ink(col.tone && typeof num === 'number' && num !== 0 ? toneOf(num) : INK.text);
        doc.text(page.fit(value, col.w - 8), col.align === 'right' ? x + col.w - 4 : x, page.y, {
          align: col.align === 'right' ? 'right' : 'left',
        });
      }
      x += col.w;
    }
    page.y += ROW;
  });

  page.y += 8;
}

/* ------------------------------------------------------------- the columns */

function movementColumns(multi: boolean, content: number): Col[] {
  return flex(
    [
      { label: 'Date', at: 0, w: 58 },
      ...(multi ? [{ label: 'Deck', at: 1, w: 72 }] : []),
      { label: 'Event', at: 2, w: 58 },
      { label: 'What', at: 3, w: 0 },
      { label: 'Set', at: 4, w: 0 },
      { label: 'Value BSV', at: 7, w: 68, align: 'right' as const, dp: 4 },
      { label: 'Value USD', at: 8, w: 58, align: 'right' as const, dp: 2 },
      { label: 'Basis BSV', at: 9, w: 68, align: 'right' as const, dp: 4 },
      { label: 'Gain BSV', at: 10, w: 68, align: 'right' as const, dp: 4, tone: true },
    ],
    ['What', 'Set'],
    [0.6, 0.4],
    content,
  );
}

function holdingColumns(multi: boolean, content: number): Col[] {
  return flex(
    [
      ...(multi ? [{ label: 'Deck', at: 0, w: 72 }] : []),
      { label: 'Collectible', at: 1, w: 0 },
      { label: 'Set', at: 2, w: 0 },
      { label: 'Acquired', at: 3, w: 62 },
      { label: 'Cost BSV', at: 4, w: 66, align: 'right' as const, dp: 4 },
      { label: 'Value BSV', at: 5, w: 66, align: 'right' as const, dp: 4 },
      { label: 'Unrealised', at: 6, w: 70, align: 'right' as const, dp: 4, tone: true },
      { label: 'Cost USD', at: 7, w: 58, align: 'right' as const, dp: 2 },
      { label: 'Value USD', at: 8, w: 60, align: 'right' as const, dp: 2 },
    ],
    ['Collectible', 'Set'],
    [0.62, 0.38],
    content,
  );
}

function summaryColumns(content: number): Col[] {
  return flex(
    [
      { label: 'Deck', at: 0, w: 0 },
      { label: 'Disposals', at: 1, w: 70, align: 'right' as const },
      { label: 'Proceeds BSV', at: 2, w: 88, align: 'right' as const, dp: 4 },
      { label: 'Realised BSV', at: 3, w: 88, align: 'right' as const, dp: 4, tone: true },
      { label: 'Held', at: 4, w: 54, align: 'right' as const },
      { label: 'Cost BSV', at: 5, w: 80, align: 'right' as const, dp: 4 },
      { label: 'Value BSV', at: 6, w: 80, align: 'right' as const, dp: 4 },
      { label: 'Unrealised BSV', at: 7, w: 96, align: 'right' as const, dp: 4, tone: true },
    ],
    ['Deck'],
    [1],
    content,
  );
}

/** Hand the width left over by the fixed columns to the wordy ones. */
function flex(columns: Col[], names: string[], share: number[], content = SHEET - M * 2): Col[] {
  const spare = content - columns.reduce((n, c) => n + c.w, 0);
  let left = spare;
  return columns.map((col) => {
    const i = names.indexOf(col.label);
    if (i === -1) return col;
    const w = i === names.length - 1 ? left : Math.round(spare * share[i]);
    left -= w;
    return { ...col, w };
  });
}

/* -------------------------------------------------------------- the footer */

/**
 * Drawn last, across every page, because "page 2 of 5" is not knowable until
 * there are five of them.
 */
function footers(page: Page, opts: StatementOpts, prepared: string) {
  const { doc, brand } = page;
  const total = doc.getNumberOfPages();
  for (let n = 1; n <= total; n += 1) {
    doc.setPage(n);
    const y = page.H - 26;
    page.line(y - 12, INK.line, 0.6);
    brand.font(400);
    doc.setFontSize(7.4);
    page.ink(INK.faint);
    doc.text(brand.text(`Yours · ${opts.title} · ${opts.period} · prepared ${prepared}`), M, y);
    doc.text(brand.text(`Page ${n} of ${total}`), page.W - M, y, {
      align: 'right',
    });
  }
}

/* --------------------------------------------------------------- the bits */

const money = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const toneOf = (n: number): Rgb => (n > 0.00005 ? INK.up : n < -0.00005 ? INK.down : INK.text);
