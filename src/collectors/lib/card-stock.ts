import { MARK_PATHS } from '@/components/brand/logo-paths';

/**
 * The stock both printed backups are cut from.
 *
 * There are two things in this app that end up on paper and in a sleeve — the
 * twelve words, and the three key slices — and they are the same artefact in
 * two formats: card proportions, the brand's green, cut marks, a guide below
 * the cut line. Keeping the chrome here is the same instinct that makes the
 * previews iframes of the real document: one layout with two renderers drifts,
 * and the copy that drifts is the one nobody looked at before pressing print.
 *
 * Everything in this module is a string. The printed page is handed whole to a
 * print context, so a document that carries its own styles cannot be broken by
 * whatever the app's stylesheet is doing that week.
 */

/** 63 × 88 mm, which is the sleeve every collector already owns. */
export const CARD_W = '63mm';
export const CARD_H = '88mm';

/** The mark, as standalone SVG at a given width. */
export function mark(size: number, ink = 'currentColor'): string {
  const paths = MARK_PATHS.map((d, i) => `<path d="${d}" fill="url(#seed-${'abcd'[i]})"/>`).join('');
  return `<svg width="${size}" height="${size * 1.26}" viewBox="0 0 140 176" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="seed-a" x1="6.8" y1="160.9" x2="84.5" y2="222.3" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
      <linearGradient id="seed-b" x1="20.5" y1="141.4" x2="84.2" y2="146.8" gradientUnits="userSpaceOnUse"><stop stop-color="#A1FF8B"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#109464"/></linearGradient>
      <linearGradient id="seed-c" x1="129.2" y1="34.6" x2="90.9" y2="93.7" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".33" stop-color="#5FE493"/><stop offset=".6" stop-color="#A1FF8B"/><stop offset="1" stop-color="#1A9E6A"/></linearGradient>
      <linearGradient id="seed-d" x1="52.9" y1="67.9" x2="70.2" y2="18.6" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
    </defs>
    ${paths}
  </svg>`.replace(/currentColor/g, ink);
}

/** The four corner marks. Trimming by eye is how a card ends up not fitting. */
export const CROPS = `<span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>`;

/**
 * Shared chrome: the sheet, the cut marks, the guide and the warning box.
 *
 * The cut marks and the rules under them are the difference between a printout
 * and a thing you end up with: a card trimmed by eye is a card that does not
 * sit in a sleeve.
 */
export const BASE = `
  * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Outfit", ui-sans-serif, system-ui, sans-serif; background: #fff; color: #0a0c0b; }
  .sheet { width: 210mm; padding: 14mm; display: flex; flex-direction: column; align-items: center; gap: 8mm; }
  .crop { position: absolute; width: 4mm; height: 4mm; border-color: #b9c0bd; }
  .crop.tl { top: -5mm; left: -5mm; border-top: 0.3mm solid; border-left: 0.3mm solid; }
  .crop.tr { top: -5mm; right: -5mm; border-top: 0.3mm solid; border-right: 0.3mm solid; }
  .crop.bl { bottom: -5mm; left: -5mm; border-bottom: 0.3mm solid; border-left: 0.3mm solid; }
  .crop.br { bottom: -5mm; right: -5mm; border-bottom: 0.3mm solid; border-right: 0.3mm solid; }
  .guide { width: 128mm; display: flex; flex-direction: column; gap: 3mm; }
  .guide h2 { font-size: 8.4pt; letter-spacing: 0.12em; text-transform: uppercase; color: #0a0c0b; }
  .guide ol { list-style: none; counter-reset: step; display: flex; flex-direction: column; gap: 2mm; }
  .guide li { counter-increment: step; display: flex; gap: 2.5mm; font-size: 7.6pt; line-height: 1.5; color: #39413e; }
  .guide li > span { flex: 1; }
  .guide li::before { content: counter(step); flex: none; width: 4.4mm; height: 4.4mm; border-radius: 4.4mm;
                      background: #109464; color: #fff; font-size: 6pt; font-weight: 700;
                      display: flex; align-items: center; justify-content: center; }
  .guide li strong { color: #0a0c0b; }
  .warn { border: 0.4mm solid #0a0c0b; border-radius: 2mm; padding: 3mm 3.5mm; font-size: 7.4pt;
          line-height: 1.5; color: #0a0c0b; }
  .warn strong { display: block; margin-bottom: 1mm; letter-spacing: 0.06em; text-transform: uppercase; font-size: 7pt; }
  @page { size: A4; margin: 0; }
  /* The page height belongs to the printer. On screen the sheet is as tall as
     it needs to be, so a preview is the artefact rather than the artefact
     floating at the top of an empty A4. */
  @media print { .sheet { min-height: 297mm; padding: 12mm; } }
`;

// Deck names and handles can be edited in Demo. Treat them as plain text in
// previews and offline sheets alike.
export const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
