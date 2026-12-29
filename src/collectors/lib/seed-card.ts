import { BASE, CARD_H, CARD_W, CROPS, mark } from '@/lib/card-stock';

/**
 * Twelve words, as a trading card you can print.
 *
 * A seed phrase on paper is the oldest advice in this industry and the least
 * followed, because the artefact is a sheet of A4 with a monospace list on it
 * that looks like nothing and feels like less. People lose it, bin it, or
 * never make it. A collector will keep a card.
 *
 * So the printed thing is the same object the rest of the app is about: card
 * proportions, the brand's own green, cut marks, and a back that tells whoever
 * finds it in twenty years what they are holding. It goes in a sleeve, in a
 * binder, in the box with everything else — which is the one place a collector
 * will actually look.
 *
 * Built as a complete HTML document rather than a React tree, for the same
 * reason the reference wallet does: the printed page is handed whole to a
 * print context, and a document that carries its own styles cannot be broken
 * by whatever the app's stylesheet is doing that week. The preview renders the
 * identical markup in an iframe, so what is on screen is what comes out.
 *
 * Nothing here is sent anywhere. The document is assembled in the page and
 * handed straight to the browser's print dialogue.
 */

export type TemplateId = 'card' | 'foil';

export interface Template {
  id: TemplateId;
  name: string;
  blurb: string;
}

export const TEMPLATES: Template[] = [
  {
    id: 'card',
    name: 'Trading card',
    blurb: 'The house card. Green frame, mark top left, words in the stat block.',
  },
  {
    id: 'foil',
    name: 'Foil parallel',
    blurb: 'The same card with the gradient turned up. Prints dark, keeps the artwork.',
  },
];

export interface CardInput {
  /** The twelve words, in order. */
  words: string[];
  /** Which deck this phrase belongs to. */
  deck: string;
  /** The handle, for whoever finds it. */
  handle: string;
  /** An SVG string for the identity QR, or null for no QR. */
  qr?: string | null;
  /** yyyy-mm-dd. Passed in so the document is deterministic to test. */
  date: string;
}

/** The twelve, as numbered cells. */
function grid(words: string[], cls = 'cell'): string {
  return words
    .map(
      (w, i) =>
        `<div class="${cls}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="w">${w}</span></div>`,
    )
    .join('');
}

function cardFace(input: CardInput, dark: boolean): string {
  const ink = dark ? '#ffffff' : '#0a0c0b';
  return `
  <div class="card ${dark ? 'dark' : ''}">
    ${CROPS}
    <header>
      ${mark(9, ink)}
      <div class="title">
        <span class="deck">${input.deck}</span>
        <span class="handle">${input.handle}</span>
      </div>
      <span class="tier">RECOVERY</span>
    </header>
    <div class="words">${grid(input.words)}</div>
    <footer>
      ${input.qr ? `<div class="qr">${input.qr}</div>` : ''}
      <div class="foot">
        <span class="foot-title">Twelve words. Keep them.</span>
        <span class="foot-body">Anyone holding this card holds the deck. Printed ${input.date}.</span>
      </div>
    </footer>
  </div>`;
}

/**
 * What to do with it, printed on the page.
 *
 * The card itself has no room for this and should not have: a card covered in
 * instructions is a card nobody sleeves. It goes under the cut line, on the
 * part of the sheet you throw away — which is also the part somebody reads
 * once, at the moment they are deciding where to put the thing.
 */
function guide(input: CardInput): string {
  return `
  <div class="guide">
    <h2>Cut along the marks</h2>
    <ol>
      <li><span><strong>Trim the four corners.</strong> The card is 63 by 88mm, which is the size every card sleeve and binder page already takes.</span></li>
      <li><span><strong>Sleeve it and file it</strong> somewhere that is not where your phone lives. A fire or a flood that reaches one should not reach both.</span></li>
      <li><span><strong>To restore ${input.deck}:</strong> install Yours, open Restore a deck, and type these twelve words into the numbered fields in this order.</span></li>
      <li><span><strong>Never photograph it</strong> and never type it into anything that did not ask on its own. A photo is a copy in somebody else&rsquo;s cloud.</span></li>
    </ol>
    <div class="warn">
      <strong>This page is the account</strong>
      Anyone holding it can move every collectible and every coin in ${input.deck}, without asking you and without being undone. There is no second copy and nobody can reissue these words. Printed ${input.date}.
    </div>
  </div>`;
}

export function renderSeedCard(template: TemplateId, input: CardInput): string {
  const styles: Record<TemplateId, string> = {
    card: `
      .card { position: relative; width: ${CARD_W}; height: ${CARD_H}; border-radius: 3.5mm; padding: 4mm; display: flex; flex-direction: column; gap: 3mm;
              background: #ffffff; border: 1.1mm solid #109464; box-shadow: none; }
      header { display: flex; align-items: center; gap: 2mm; }
      .title { display: flex; flex-direction: column; flex: 1; min-width: 0; }
      .deck { font-size: 9pt; font-weight: 800; letter-spacing: -0.02em; }
      .handle { font-size: 6pt; color: #5c6562; }
      .tier { font-size: 5.4pt; font-weight: 800; letter-spacing: 0.14em; color: #109464; }
      .words { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6mm; flex: 1; align-content: stretch; }
      .cell { display: flex; align-items: center; gap: 1.4mm; background: #f1f6f3; border-radius: 1.6mm; padding: 1.4mm 2mm; }
      .n { font-size: 5.4pt; color: #8c9693; font-variant-numeric: tabular-nums; }
      .w { font-size: 8.4pt; font-weight: 700; letter-spacing: -0.01em; }
      footer { display: flex; gap: 2.5mm; align-items: flex-end; }
      .qr svg { width: 15mm; height: 15mm; }
      .foot { display: flex; flex-direction: column; gap: 0.6mm; }
      .foot-title { font-size: 6.4pt; font-weight: 800; }
      .foot-body { font-size: 5.4pt; color: #5c6562; line-height: 1.4; }
    `,
    foil: `
      .card { position: relative; width: ${CARD_W}; height: ${CARD_H}; border-radius: 3.5mm; padding: 4mm; display: flex; flex-direction: column; gap: 3mm;
              background: linear-gradient(150deg, #04120c 0%, #0b2a1c 45%, #04120c 100%); color: #fff; border: 0.8mm solid #1f6f4d; }
      .card::after { content: ""; position: absolute; inset: 0; border-radius: 3.5mm;
                     background: linear-gradient(115deg, rgba(161,255,139,0) 30%, rgba(161,255,139,0.22) 48%, rgba(95,228,147,0) 62%); pointer-events: none; }
      header { display: flex; align-items: center; gap: 2mm; position: relative; z-index: 1; }
      .title { display: flex; flex-direction: column; flex: 1; min-width: 0; }
      .deck { font-size: 9pt; font-weight: 800; letter-spacing: -0.02em; color: #fff; }
      .handle { font-size: 6pt; color: #8fd9b4; }
      .tier { font-size: 5.4pt; font-weight: 800; letter-spacing: 0.14em; color: #A1FF8B; }
      .words { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6mm; flex: 1; align-content: stretch; position: relative; z-index: 1; }
      .cell { display: flex; align-items: center; gap: 1.4mm; background: rgba(255,255,255,0.07); border: 0.2mm solid rgba(161,255,139,0.22); border-radius: 1.6mm; padding: 1.4mm 2mm; }
      .n { font-size: 5.4pt; color: #6fae8c; font-variant-numeric: tabular-nums; }
      .w { font-size: 8.4pt; font-weight: 700; color: #fff; letter-spacing: -0.01em; }
      footer { display: flex; gap: 2.5mm; align-items: flex-end; position: relative; z-index: 1; }
      .qr { background: #fff; padding: 0.8mm; border-radius: 1mm; }
      .qr svg { width: 14mm; height: 14mm; display: block; }
      .foot { display: flex; flex-direction: column; gap: 0.6mm; }
      .foot-title { font-size: 6.4pt; font-weight: 800; color: #A1FF8B; }
      .foot-body { font-size: 5.4pt; color: #9fc9b4; line-height: 1.4; }
    `,
  };

  const body = cardFace(input, template === 'foil');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${input.deck} recovery</title>
<style>${BASE}${styles[template]}</style></head>
<body><div class="sheet">
  ${body}
  ${guide(input)}
</div></body></html>`;
}
