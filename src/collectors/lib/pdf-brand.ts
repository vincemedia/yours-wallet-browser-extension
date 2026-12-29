import type { jsPDF } from 'jspdf';
import { MARK_PATHS, WORDMARK_PATH } from '@/components/brand/logo-paths';

/**
 * The brand, as a PDF can carry it.
 *
 * A generated document is the one artefact that leaves this app and gets
 * looked at somewhere else — forwarded to an accountant, filed, printed. For
 * years it went out set in Helvetica with a green circle standing in for the
 * mark, which is the typographic equivalent of a photocopy.
 *
 * Two things fix that, and both have to be fetched before anything is drawn:
 * the real lockup, rasterised in the page from the same path data every other
 * screen draws, and Outfit itself, embedded so the file reads as the product
 * it came out of. Embedding the face also buys the whole of Unicode — jsPDF's
 * built-in Helvetica is Latin-1, which is why names used to come out with
 * their accents filed off.
 *
 * Both degrade rather than fail. A document with no logo is worth printing; a
 * download that threw because a font did not arrive is not.
 */

/** The ink the printed documents are set in. RGB, to match the seed card. */
export const INK = {
  /** Near-black, the same #0a0c0b the card is printed in. */
  text: [10, 12, 11],
  /** Secondary copy. */
  soft: [92, 101, 98],
  /** Labels and anything that should recede. */
  faint: [140, 150, 146],
  /** Hairlines. */
  line: [223, 231, 227],
  /** The panel fill behind a figure, and the zebra in a table. */
  panel: [241, 246, 243],
  /** One shade lighter, for alternate rows. */
  zebra: [247, 250, 248],
  /** The brand green, for structure rather than decoration. */
  green: [16, 148, 100],
  /** The light green a rule under a heading is drawn in. */
  rule: [183, 219, 201],
  /** A gain. */
  up: [15, 122, 85],
  /** A loss. */
  down: [176, 48, 42],
} as const;

export type Rgb = readonly [number, number, number] | readonly number[];

export interface Brand {
  /** True when Outfit got embedded, false when the document is on Helvetica. */
  typeface: boolean;
  /** The lockup as a PNG data URL, with the aspect to draw it at. */
  logo: { data: string; ratio: number } | null;
  /** Put the face on at a weight. */
  font: (weight: 400 | 600 | 800) => void;
  /** A string the current face can actually set. */
  text: (s: string) => string;
}

const WEIGHTS = { 400: 'normal', 600: 'medium', 800: 'bold' } as const;

/**
 * Helvetica is Latin-1: keep the base of an accented letter and drop the rest,
 * so a name with a mark in it comes out readable rather than as a lozenge.
 * Only used when the real face did not load.
 */
const toLatin = (s: string) =>
  s
    .replace(/[−–—]/g, '-')
    .replace(/…/g, '...')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E]/g, '');

/** Base64 without blowing the stack on a 48KB font. */
function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/**
 * The lockup, drawn by the browser and handed over as pixels.
 *
 * Rasterised here rather than shipped as a file so there is still one source
 * for the artwork: change `logo-paths.ts` and the statement changes with
 * everything else. Three times the size it is placed at, so it stays crisp on
 * paper.
 */
async function rasterise(ink: string, width: number): Promise<string | null> {
  try {
    const leaves = MARK_PATHS.map((d, i) => `<path d="${d}" fill="url(#pdf-${'abcd'[i]})"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round(
      (width * 215) / 577,
    )}" viewBox="0 0 577 215" fill="none">
      <defs>
        <linearGradient id="pdf-a" x1="6.8" y1="160.9" x2="84.5" y2="222.3" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
        <linearGradient id="pdf-b" x1="20.5" y1="141.4" x2="84.2" y2="146.8" gradientUnits="userSpaceOnUse"><stop stop-color="#A1FF8B"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#109464"/></linearGradient>
        <linearGradient id="pdf-c" x1="129.2" y1="34.6" x2="90.9" y2="93.7" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".33" stop-color="#5FE493"/><stop offset=".6" stop-color="#A1FF8B"/><stop offset="1" stop-color="#1A9E6A"/></linearGradient>
        <linearGradient id="pdf-d" x1="52.9" y1="67.9" x2="70.2" y2="18.6" gradientUnits="userSpaceOnUse"><stop stop-color="#109464"/><stop offset=".51" stop-color="#5FE493"/><stop offset="1" stop-color="#A1FF8B"/></linearGradient>
      </defs>
      ${leaves}
      <path d="${WORDMARK_PATH}" fill="${ink}"/>
    </svg>`;

    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round((width * 215) / 577);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** Outfit at three weights, and the mark, ready to draw. */
export async function loadBrand(doc: jsPDF): Promise<Brand> {
  const [typeface, logo] = await Promise.all([embedOutfit(doc), rasterise('#0a0c0b', 720)]);

  return {
    typeface,
    logo: logo ? { data: logo, ratio: 577 / 215 } : null,
    font: (weight) =>
      typeface ? doc.setFont('Outfit', WEIGHTS[weight]) : doc.setFont('helvetica', weight === 400 ? 'normal' : 'bold'),
    text: (s) => (typeface ? s : toLatin(s)),
  };
}

async function embedOutfit(doc: jsPDF): Promise<boolean> {
  try {
    const files = await Promise.all(
      ([400, 600, 800] as const).map(async (weight) => {
        const res = await fetch(`/brand/fonts/outfit-${weight}.ttf`);
        if (!res.ok) throw new Error(String(res.status));
        return { weight, data: toBase64(await res.arrayBuffer()) };
      }),
    );
    for (const { weight, data } of files) {
      const file = `Outfit-${weight}.ttf`;
      doc.addFileToVFS(file, data);
      // Registered under a style name of its own rather than through jsPDF's
      // weight mapping, which collapses anything that is not 400 or 700.
      doc.addFont(file, 'Outfit', WEIGHTS[weight]);
    }
    return true;
  } catch {
    return false;
  }
}
