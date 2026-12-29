import { BASE, CARD_H, CARD_W, CROPS, mark } from '@/lib/card-stock';
import type { Slice } from '@/lib/key-slices';

/**
 * Key slices, as three cards you can print.
 *
 * The same artefact as the seed card and deliberately so — card proportions,
 * the brand's green, cut marks, a guide on the part of the sheet you throw
 * away — because the whole argument for printing a backup as a card is that a
 * collector keeps cards. Three of them, one per page, in one print job.
 *
 * One job rather than three is the lesson the reference wallet learned the
 * expensive way: it split the shares into a dialogue each so no single spooled
 * job ever held enough to rebuild the phrase, and found that the second and
 * third dialogues were invisible, so people kept slice one and nothing else.
 * A backup nobody completes is worse than a backup that was briefly all in one
 * spool. So: one dialogue, three pages, and the guide tells you to separate
 * them the moment they come off the printer.
 *
 * Every string here is a string. The document is handed whole to a print
 * context, so it carries its own styles and nothing in the app can break it.
 */

export type SliceTemplateId = 'card' | 'foil';

export interface SliceTemplate {
  id: SliceTemplateId;
  name: string;
  blurb: string;
}

export const SLICE_TEMPLATES: SliceTemplate[] = [
  {
    id: 'card',
    name: 'Trading card',
    blurb: 'The house card, three pages. Green frame, the code in the stat block, light on toner.',
  },
  {
    id: 'foil',
    name: 'Foil parallel',
    blurb: 'The same three with the gradient turned up. Prints dark, and the code stays legible on it.',
  },
];

export interface SliceCardInput {
  /** The three slices, in order. */
  slices: Slice[];
  /** Which deck these rebuild. */
  deck: string;
  /** The handle, for whoever finds one in a drawer. */
  handle: string;
  /** A QR SVG per slice, index-aligned, or null for no QR. */
  qrs?: (string | null)[];
  /** yyyy-mm-dd. Passed in so the document is deterministic to test. */
  date: string;
}

/**
 * The code, broken where it should break.
 *
 * It does not fit on one line at a size anybody would transcribe from, and
 * letting it wrap wherever it runs out is how a group of four becomes two
 * groups of two — which is precisely the kind of thing somebody copies back
 * wrong at the worst possible moment. So every break is chosen and nothing is
 * allowed to re-wrap: the header, then the payload split on a dash, then the
 * rest with the set code on the end.
 *
 * Read straight down and typed without the line breaks, it is exactly the
 * string the restore screen expects — whitespace never survives parsing.
 */
function code(slice: Slice): string {
  // version . split . x . payload . tag
  const parts = slice.text.split('.');
  const head = `${parts.slice(0, 3).join('.')}.`;
  const groups = parts[3].split('-');
  const at = Math.ceil(groups.length / 2);
  const lines = [
    // The trailing dash stays on the line it belongs to, so the eye reads a
    // continuation rather than a group that has gone missing.
    `${groups.slice(0, at).join('-')}-`,
    `${groups.slice(at).join('-')}.${parts[4]}`,
  ];
  return `
    <div class="code">
      <span class="code-head">${head}</span>
      ${lines.map((line) => `<span class="code-body">${line}</span>`).join('\n      ')}
    </div>`;
}

function face(input: SliceCardInput, slice: Slice, index: number, dark: boolean): string {
  const ink = dark ? '#ffffff' : '#0a0c0b';
  const qr = input.qrs?.[index] ?? null;
  return `
  <div class="card ${dark ? 'dark' : ''}">
    ${CROPS}
    <header>
      ${mark(9, ink)}
      <div class="title">
        <span class="deck">${input.deck}</span>
        <span class="handle">${input.handle}</span>
      </div>
      <span class="tier">SLICE ${slice.x}/${slice.total}</span>
    </header>

    <div class="pip">
      ${Array.from({ length: slice.total }, (_, i) => `<span class="dot ${i === index ? 'on' : ''}"></span>`).join('')}
      <span class="pip-note">Any ${slice.threshold} of ${slice.total}</span>
    </div>

    ${qr ? `<div class="qr">${qr}</div>` : ''}

    <div class="block">
      <span class="block-label">Slice code</span>
      ${code(slice)}
    </div>

    <footer>
      <span class="foot-title">On its own this is nothing.</span>
      <span class="foot-body">With any other slice it is the whole of ${input.deck}. Printed <span class="nobr">${input.date}</span>.</span>
    </footer>
  </div>`;
}

/**
 * What to do with it, on the part of the sheet you cut off.
 *
 * The card has no room for this and should not have one — a card covered in
 * instructions is a card nobody sleeves. It goes under the cut line, which is
 * also the only part anybody reads, once, at the moment they are deciding
 * where to put the thing.
 */
function guide(input: SliceCardInput, slice: Slice): string {
  return `
  <div class="guide">
    <h2>Slice ${slice.x} of ${slice.total} &mdash; cut along the marks</h2>
    <ol>
      <li><span><strong>Separate the three pages now.</strong> They came off one printer in one stack, which is the one moment all three are in the same place. Cutting them apart is the whole point of there being three.</span></li>
      <li><span><strong>Three places, not one.</strong> Any ${slice.threshold} of the ${slice.total} rebuild ${input.deck}, so you can lose one and lose nothing. Two in the same drawer is a single card with extra steps.</span></li>
      <li><span><strong>To restore ${input.deck}:</strong> install Yours, open Restore a deck, choose <strong>I have key slices</strong>, and enter any ${slice.threshold} of the ${slice.total} codes. The square holds this card&rsquo;s code as well, for a camera rather than a keyboard.</span></li>
      <li><span><strong>Never photograph two of them.</strong> One photo is harmless. Two in the same camera roll is the phrase itself, in somebody else&rsquo;s cloud.</span></li>
    </ol>
    <div class="warn">
      <strong>Two of these pages are the account</strong>
      Anyone holding any ${slice.threshold} can move every collectible and every coin in ${input.deck}, without asking you and without being undone. Nobody can reissue them and there is no second set. Printed ${input.date}.
    </div>
  </div>`;
}

const PAGING = `
  .sheet { page-break-after: always; }
  .sheet.last { page-break-after: auto; }
`;

/** Shape shared by both templates, so only the paint differs between them. */
const SHELL = `
  .card { position: relative; width: ${CARD_W}; height: ${CARD_H}; border-radius: 3.5mm; padding: 4mm;
          display: flex; flex-direction: column; gap: 2.6mm; }
  header { display: flex; align-items: center; gap: 2mm; position: relative; z-index: 1; }
  .title { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .deck { font-size: 9pt; font-weight: 800; letter-spacing: -0.02em; }
  .handle { font-size: 6pt; }
  .tier { font-size: 5.4pt; font-weight: 800; letter-spacing: 0.14em; }
  .pip { display: flex; align-items: center; gap: 1.4mm; position: relative; z-index: 1; }
  .dot { width: 2.2mm; height: 2.2mm; border-radius: 2.2mm; }
  .pip-note { margin-left: auto; font-size: 5.4pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
  .qr { position: relative; z-index: 1; align-self: center; }
  .qr svg { width: 27mm; height: 27mm; display: block; }
  .block { position: relative; z-index: 1; display: flex; flex-direction: column; gap: 1.2mm;
           border-radius: 1.8mm; padding: 2.6mm 2.4mm; flex: 1; justify-content: center; }
  .block-label { font-size: 5.4pt; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; }
  /* Monospace and loose: this is the one thing on the card somebody has to
     copy out a character at a time, years from now, probably by lamplight. */
  /* Pre-formatted is the point: every break in here was chosen, and a
     printer that re-wraps one has split a group of four in half. */
  .code { display: flex; flex-direction: column; gap: 0.3mm; white-space: pre;
          font-family: "SFMono-Regular", ui-monospace, "Courier New", monospace; }
  .code-head { font-size: 6.4pt; letter-spacing: 0.02em; }
  .code-body { font-size: 9.4pt; font-weight: 700; letter-spacing: 0.02em; }
  .nobr { white-space: nowrap; }
  footer { display: flex; flex-direction: column; gap: 0.6mm; position: relative; z-index: 1; }
  .foot-title { font-size: 6.4pt; font-weight: 800; }
  .foot-body { font-size: 5.4pt; line-height: 1.4; }
`;

const PAINT: Record<SliceTemplateId, string> = {
  card: `
    .card { background: #ffffff; border: 1.1mm solid #109464; }
    .deck { color: #0a0c0b; }
    .handle { color: #5c6562; }
    .tier { color: #109464; }
    .dot { background: #d8e3dd; }
    .dot.on { background: #109464; }
    .pip-note { color: #8c9693; }
    .block { background: #f1f6f3; }
    .block-label { color: #5c6562; }
    .code-head { color: #5c6562; }
    .code-body { color: #0a0c0b; }
    .foot-title { color: #0a0c0b; }
    .foot-body { color: #5c6562; }
  `,
  foil: `
    .card { background: linear-gradient(150deg, #04120c 0%, #0b2a1c 45%, #04120c 100%);
            color: #fff; border: 0.8mm solid #1f6f4d; }
    .card::after { content: ""; position: absolute; inset: 0; border-radius: 3.5mm; pointer-events: none;
                   background: linear-gradient(115deg, rgba(161,255,139,0) 30%, rgba(161,255,139,0.22) 48%, rgba(95,228,147,0) 62%); }
    .deck { color: #fff; }
    .handle { color: #8fd9b4; }
    .tier { color: #A1FF8B; }
    .dot { background: rgba(255,255,255,0.16); }
    .dot.on { background: #A1FF8B; }
    .pip-note { color: #6fae8c; }
    /* The QR goes on white whatever the card does. A dark QR on a dark card is
       a square a camera will not read, which is the one job it has. */
    .qr { background: #fff; padding: 1.4mm; border-radius: 1.4mm; }
    .block { background: rgba(255,255,255,0.07); border: 0.2mm solid rgba(161,255,139,0.22); }
    .block-label { color: #6fae8c; }
    .code-head { color: #8fd9b4; }
    .code-body { color: #fff; }
    .foot-title { color: #A1FF8B; }
    .foot-body { color: #9fc9b4; }
  `,
};

/**
 * The whole document: one page per slice, in order.
 *
 * `only`, when given, renders that one slice as a standalone single page —
 * for a reprint of the one that went missing, and for previews that want a
 * page rather than a stack.
 */
export function renderSliceCards(template: SliceTemplateId, input: SliceCardInput, only?: number): string {
  const picked = only === undefined ? input.slices : [input.slices[only]];
  const dark = template === 'foil';

  const pages = picked
    .map((slice, i) => {
      const index = only === undefined ? i : only;
      return `<div class="sheet${i === picked.length - 1 ? ' last' : ''}">
    ${face(input, slice, index, dark)}
    ${guide(input, slice)}
  </div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${input.deck} key slices</title>
<style>${BASE}${PAGING}${SHELL}${PAINT[template]}</style></head>
<body>
${pages}
</body></html>`;
}
