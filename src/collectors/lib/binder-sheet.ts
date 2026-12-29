import { MARK_PATHS } from '@/components/brand/logo-paths';

/**
 * Your collection, on paper.
 *
 * The printing machinery in this app made exactly one thing: a recovery card.
 * It is the same machinery — a complete HTML document handed to a print
 * context, carrying its own styles so nothing the app's stylesheet is doing
 * that week can break it — and the audience is people who sleeve cards and
 * file binder pages. A collection that cannot be put in a binder is the one
 * promise a collectible wallet makes and never keeps.
 *
 * Two things come out of it. A binder page is nine cards at 63 by 88mm, three
 * across, which is the page every nine-pocket sheet in the world is cut for.
 * A single card is a front and a back, printed side by side with the fold
 * between them, because the back is where the rarity and the chain of custody
 * go and a card with nothing on its back is a photograph.
 *
 * Artwork is referenced rather than embedded. The document is handed to a
 * frame on this origin, so `/collectibles/x.webp` resolves against the app and
 * the browser prints what it already has in cache.
 */

export type SheetId = 'binder' | 'card';

export interface Face {
  id: string;
  name: string;
  shortName: string;
  set: string;
  image: string;
  /** Intrinsic, so a card that is not square is not cropped into one. */
  width: number;
  height: number;
  rarity: string | null;
  rank: number;
  /** How many there are in the set, printed as "rank of size". */
  size: number;
  mintNumber: string | null;
  /** Hex pair, for the ground a contained picture sits on. */
  stops: string[];
}

export interface CardBack {
  /** Trait name, value, and how much of the set carries it. */
  traits: { name: string; value: string; share: number | null }[];
  /** Newest first. */
  history: { when: string; what: string; who?: string; price?: string }[];
  outpoint: string;
  issuer: string | null;
  released: string | null;
  /** Whether this deck is the one holding it. */
  held: boolean;
}

export interface SheetInput {
  faces: Face[];
  /** Which deck these came out of, and the name of the pile. */
  deck: string;
  title: string;
  /** yyyy-mm-dd. Passed in so the document is deterministic to test. */
  date: string;
  /** Only for a single card. */
  back?: CardBack;
}

/** 63 × 88 mm, which is the sleeve every collector already owns. */
const CARD_W = '63mm';
const CARD_H = '88mm';
/** Nine to a page, which is what a binder sheet holds. */
const PER_PAGE = 9;

/** The mark, as standalone SVG at a given width. */
function mark(size: number): string {
  const paths = MARK_PATHS.map((d, i) => `<path d="${d}" fill="url(#bin-${'abcd'[i]})"/>`).join('');
  return `<svg width="${size}" height="${size * 1.26}" viewBox="0 0 140 176" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="bin-a" x1="6.8" y1="160.9" x2="84.5" y2="222.3" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
      <linearGradient id="bin-b" x1="20.5" y1="141.4" x2="84.2" y2="146.8" gradientUnits="userSpaceOnUse"><stop stop-color="#A1FF8B"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#109464"/></linearGradient>
      <linearGradient id="bin-c" x1="129.2" y1="34.6" x2="90.9" y2="93.7" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".33" stop-color="#5FE493"/><stop offset=".6" stop-color="#A1FF8B"/><stop offset="1" stop-color="#1A9E6A"/></linearGradient>
      <linearGradient id="bin-d" x1="52.9" y1="67.9" x2="70.2" y2="18.6" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
    </defs>
    ${paths}
  </svg>`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Square artwork fills its frame; anything else keeps its shape. */
const square = (face: Face) => Math.abs(face.width / face.height - 1) < 0.04;

/**
 * One card, front.
 *
 * The artwork is the card. Everything else is a strip along the bottom, which
 * is where a trading card has always put it, and the frame is the brand's
 * green at a weight that survives a domestic printer.
 */
function front(face: Face, cut = true): string {
  const fill = square(face);
  return `
  <div class="card">
    ${cut ? '<span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>' : ''}
    <div class="art ${fill ? 'fill' : 'fit'}" style="--a:${esc(face.stops[0] ?? '#0a0c0b')};--b:${esc(face.stops[1] ?? '#109464')}">
      <img src="${esc(face.image)}" alt="">
    </div>
    <div class="strip">
      <div class="who">
        <span class="nm">${esc(face.shortName)}</span>
        <span class="st">${esc(face.set)}</span>
      </div>
      <div class="rk">
        ${face.rarity ? `<span class="rarity">${esc(face.rarity)}</span>` : ''}
        <span class="num">${face.rank} / ${face.size}</span>
      </div>
    </div>
    <span class="markdot">${mark(4.6)}</span>
  </div>`;
}

/**
 * The back.
 *
 * Everything a collector would want and the front has no room for: what the
 * traits are and how rare each one is, where the thing has been, and the
 * outpoint, which is the only line on the card that could ever be checked
 * against the chain.
 */
function back(face: Face, data: CardBack, date: string, deck: string): string {
  const traits = data.traits
    .slice(0, 7)
    .map(
      (t) =>
        `<li><span class="t">${esc(t.name)}</span><span class="v">${esc(t.value)}</span>${
          t.share === null ? '' : `<span class="s">${(t.share * 100).toFixed(t.share < 0.01 ? 2 : 0)}%</span>`
        }</li>`,
    )
    .join('');

  const history = data.history
    .slice(0, 5)
    .map(
      (h) =>
        `<li><span class="when">${esc(h.when)}</span><span class="what">${esc(
          h.what,
        )}${h.who ? ` · ${esc(h.who)}` : ''}</span>${h.price ? `<span class="price">${esc(h.price)}</span>` : ''}</li>`,
    )
    .join('');

  return `
  <div class="card back">
    <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
    <header>
      ${mark(5)}
      <div class="title">
        <span class="deck">${esc(face.name)}</span>
        <span class="handle">${esc(face.set)}</span>
      </div>
    </header>

    <section>
      <h3>Traits</h3>
      <ul class="traits">${traits || '<li><span class="t">None recorded</span></li>'}</ul>
    </section>

    <section>
      <h3>Provenance</h3>
      <ul class="history">${history}</ul>
    </section>

    <footer>
      <span class="out">${esc(data.outpoint)}</span>
      <span class="foot-body">${
        data.issuer ? `${esc(data.issuer)} · ` : ''
      }${data.released ? `minted ${esc(data.released)}` : ''}${data.held ? ` · held in ${esc(deck)}` : ''}</span>
      <span class="foot-body">yours.org · printed ${esc(date)}</span>
    </footer>
  </div>`;
}

/** The sheet's own header, on the part you throw away. */
function masthead(input: SheetInput, page: number, pages: number): string {
  return `
  <header class="mast">
    ${mark(5.4)}
    <div class="mast-title">
      <span class="mt">${esc(input.title)}</span>
      <span class="ms">${esc(input.deck)} · yours.org</span>
    </div>
    <span class="mp">${pages > 1 ? `Page ${page} of ${pages} · ` : ''}Printed ${esc(input.date)}</span>
  </header>`;
}

const BASE = `
  * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Outfit", ui-sans-serif, system-ui, sans-serif; background: #fff; color: #0a0c0b; }
  .sheet { width: 210mm; padding: 9mm 5.5mm; display: flex; flex-direction: column; align-items: center; gap: 5mm; }
  .sheet + .sheet { page-break-before: always; }
  .mast { width: 199mm; display: flex; align-items: center; gap: 2.5mm; }
  .mast-title { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .mt { font-size: 9pt; font-weight: 800; letter-spacing: -0.02em; }
  .ms { font-size: 6pt; color: #5c6562; }
  .mp { font-size: 6pt; color: #8c9693; }

  .grid { width: 199mm; display: grid; grid-template-columns: repeat(3, ${CARD_W}); gap: 5mm; justify-content: space-between; }

  .card { position: relative; width: ${CARD_W}; height: ${CARD_H}; border-radius: 3.5mm; padding: 2.4mm;
          display: flex; flex-direction: column; gap: 2mm; background: #fff; border: 0.9mm solid #109464; overflow: hidden; }
  .crop { position: absolute; width: 3mm; height: 3mm; border-color: #b9c0bd; }
  .crop.tl { top: -4mm; left: -4mm; border-top: 0.3mm solid; border-left: 0.3mm solid; }
  .crop.tr { top: -4mm; right: -4mm; border-top: 0.3mm solid; border-right: 0.3mm solid; }
  .crop.bl { bottom: -4mm; left: -4mm; border-bottom: 0.3mm solid; border-left: 0.3mm solid; }
  .crop.br { bottom: -4mm; right: -4mm; border-bottom: 0.3mm solid; border-right: 0.3mm solid; }

  .art { position: relative; flex: 1; min-height: 0; border-radius: 2mm; overflow: hidden; display: flex;
         align-items: center; justify-content: center; }
  .art img { display: block; }
  /* Square artwork reaches its own corners and may be cropped to the frame.
     A trading card does not, and cropping one is a picture of its middle. */
  .art.fill img { width: 100%; height: 100%; object-fit: cover; }
  .art.fit { background: linear-gradient(160deg, var(--a), var(--b)); }
  .art.fit img { max-width: 100%; max-height: 100%; object-fit: contain; }

  .strip { display: flex; align-items: flex-end; justify-content: space-between; gap: 1.5mm; }
  .who { display: flex; flex-direction: column; min-width: 0; }
  .nm { font-size: 7.4pt; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 38mm; }
  .st { font-size: 5pt; color: #5c6562; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 38mm; }
  .rk { display: flex; flex-direction: column; align-items: flex-end; }
  .rarity { font-size: 5pt; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #109464; }
  .num { font-size: 5.4pt; color: #8c9693; font-variant-numeric: tabular-nums; }
  .markdot { position: absolute; top: 2.6mm; right: 3mm; opacity: 0.9; }

  .guide { width: 199mm; display: flex; flex-direction: column; gap: 2mm; }
  .guide h2 { font-size: 7.6pt; letter-spacing: 0.12em; text-transform: uppercase; }
  .guide p { font-size: 7pt; line-height: 1.5; color: #39413e; }

  @page { size: A4; margin: 0; }
  @media print { .sheet { min-height: 297mm; } }
`;

const CARD_STYLES = `
  .pair { width: 199mm; display: flex; gap: 8mm; justify-content: center; }
  .card.back { border-color: #0a0c0b; gap: 2.4mm; padding: 3.4mm; }
  .card.back header { display: flex; align-items: center; gap: 2mm; }
  .card.back .title { display: flex; flex-direction: column; min-width: 0; }
  .card.back .deck { font-size: 7.6pt; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 48mm; }
  .card.back .handle { font-size: 5.4pt; color: #5c6562; }
  .card.back section { display: flex; flex-direction: column; gap: 1.2mm; }
  .card.back h3 { font-size: 5.4pt; letter-spacing: 0.12em; text-transform: uppercase; color: #109464; }
  .card.back ul { list-style: none; display: flex; flex-direction: column; gap: 0.9mm; }
  .traits li { display: flex; align-items: baseline; gap: 1.4mm; font-size: 5.8pt; }
  .traits .t { color: #8c9693; width: 16mm; flex: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .traits .v { flex: 1; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .traits .s { color: #109464; font-variant-numeric: tabular-nums; }
  .history li { display: flex; align-items: baseline; gap: 1.4mm; font-size: 5.6pt; }
  .history .when { color: #8c9693; width: 15mm; flex: none; font-variant-numeric: tabular-nums; }
  .history .what { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .history .price { font-weight: 700; font-variant-numeric: tabular-nums; }
  .card.back footer { margin-top: auto; display: flex; flex-direction: column; gap: 0.8mm; }
  .card.back .out { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 4.6pt; color: #8c9693; word-break: break-all; }
  .card.back .foot-body { font-size: 5pt; color: #5c6562; }
`;

export function renderSheet(kind: SheetId, input: SheetInput): string {
  const body = kind === 'card' ? cardPair(input) : binder(input);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(input.title)}</title>
<style>${BASE}${kind === 'card' ? CARD_STYLES : ''}</style></head>
<body>${body}</body></html>`;
}

function binder(input: SheetInput): string {
  const pages = Math.max(1, Math.ceil(input.faces.length / PER_PAGE));
  return Array.from({ length: pages }, (_, page) => {
    const slice = input.faces.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    return `<div class="sheet">
      ${masthead(input, page + 1, pages)}
      <div class="grid">${slice.map((face) => front(face)).join('')}</div>
      ${
        page === pages - 1
          ? `<div class="guide">
              <h2>Cut along the marks</h2>
              <p>Each card is 63 by 88mm, which is what a nine-pocket binder page and every sleeve already take. Trim the four corners, sleeve them, and the shelf in the app is the shelf on the table.</p>
            </div>`
          : ''
      }
    </div>`;
  }).join('');
}

function cardPair(input: SheetInput): string {
  const face = input.faces[0];
  if (!face) return '';
  return `<div class="sheet">
    ${masthead(input, 1, 1)}
    <div class="pair">
      ${front(face)}
      ${input.back ? back(face, input.back, input.date, input.deck) : ''}
    </div>
    <div class="guide">
      <h2>Front and back</h2>
      <p>Trim both to the marks and put them back to back in one sleeve. The front is the card; the back is everything a sleeve hides — what the traits are, how rare each one is, and every hand it has been through.</p>
    </div>
  </div>`;
}
