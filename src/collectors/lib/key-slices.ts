import { hashUnit, rng } from '@/lib/rng';
import { LENGTH, WORDS, phraseFor, seedOf } from '@/lib/seed-phrase';

/**
 * Key slices — the twelve words, split into three pieces, any two of which
 * put them back.
 *
 * A single card is a single point of failure in both directions at once: lose
 * it and the deck is gone, let somebody read it and the deck is theirs. Three
 * slices in three places break that trade-off. No one slice says anything, two
 * rebuild the phrase, and losing one costs nothing.
 *
 * This is the real arithmetic, not a stand-in. Shamir's scheme over GF(256),
 * one polynomial per word: f(x) = secret + a·x, evaluated at x = 1, 2, 3.
 * Two points determine a line, so two slices determine every word; one point
 * determines nothing, because every secret has an `a` that passes through it.
 * The phrase this prototype splits is not a key — see `seed-phrase.ts` — but
 * the split itself behaves exactly as it would over real entropy, which is the
 * part the screens and the printed card are demonstrating.
 *
 * The three slices are DERIVED, never stored. Printing twice has to produce
 * the same three pieces, or a collector with slice two from March and slice
 * three from June holds two things that do not go together. So the polynomial
 * coefficients come out of the seeded stream like every other fabricated
 * number in this app.
 */

/** Any two of three. Fixed here because every printed page says so. */
export const THRESHOLD = 2;
export const TOTAL = 3;

/**
 * Crockford's alphabet: no I, L, O or U.
 *
 * Somebody is going to read this off a card and type it into a phone, and the
 * pairs that cost them are 1/I, 0/O and the word a stray U makes. Dropping
 * four letters is cheaper than a slice that will not go back in.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// ── GF(256) ──────────────────────────────────────────────────────────────────

/**
 * Multiply in GF(2^8), AES's polynomial.
 *
 * Bytes are polynomials here, so this is long multiplication with XOR for
 * addition and a reduction every time the top bit carries out.
 */
function mul(a: number, b: number): number {
  let x = a;
  let y = b;
  let out = 0;
  for (let i = 0; i < 8; i += 1) {
    if (y & 1) out ^= x;
    const carry = x & 0x80;
    x = (x << 1) & 0xff;
    if (carry) x ^= 0x1b;
    y >>= 1;
  }
  return out;
}

/** The multiplicative inverse, as a^254. Every non-zero byte has one. */
function inv(a: number): number {
  let out = 1;
  for (let i = 0; i < 254; i += 1) out = mul(out, a);
  return out;
}

// ── The secret ───────────────────────────────────────────────────────────────

/**
 * Twelve words as twelve bytes.
 *
 * The house list is twenty-four long, so a word is an index that fits in a
 * byte with room to spare. Returns null for anything not on the list, which is
 * the one input this cannot represent.
 */
function bytesOf(words: string[]): number[] | null {
  const out: number[] = [];
  for (let i = 0; i < LENGTH; i += 1) {
    const at = WORDS.indexOf((words[i] ?? '').trim().toLowerCase());
    if (at < 0) return null;
    out.push(at);
  }
  return out;
}

/**
 * Four characters that say "these pieces are from one phrase".
 *
 * Its whole job is to catch the drawer with slices from two different decks in
 * it: mismatched tags mean the two will never recombine into anything, and
 * saying so at the point of typing is better than handing back twelve words
 * that are not a phrase. Taken over the recombined phrase, so it also
 * verifies the recombination itself rather than just agreeing with a header.
 */
function tagOf(words: string[]): string {
  // hashUnit divides a 32-bit mixer by 2^32, which is exact, so the top
  // twenty bits come back out of the double without rounding.
  let n = Math.floor(hashUnit(`slice-tag:${seedOf(words)}`) * 2 ** 20);
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out = ALPHABET[n & 31] + out;
    n >>>= 5;
  }
  return out;
}

// ── Base32 ───────────────────────────────────────────────────────────────────

function encode(bytes: number[]): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += ALPHABET[(value >>> bits) & 31];
    }
  }
  // The last group is short unless the payload happens to divide by five.
  if (bits) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function decode(text: string, length: number): number[] | null {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of text) {
    const at = ALPHABET.indexOf(ch);
    if (at < 0) return null;
    value = (value << 5) | at;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  return out.length >= length ? out.slice(0, length) : null;
}

/** Groups of four, so a human can keep their place reading it out. */
function group(text: string): string {
  return (text.match(/.{1,4}/g) ?? []).join('-');
}

// ── Making them ──────────────────────────────────────────────────────────────

export interface Slice {
  /** 1, 2 or 3 — which of the three this is, and its x in the polynomial. */
  x: number;
  threshold: number;
  total: number;
  /** The canonical string, as printed and as typed back in. */
  text: string;
}

/**
 * The three slices of a deck's phrase.
 *
 * Keyed on the deck rather than on the words so that it lines up with the
 * phrase the backup screen shows, which is `phraseFor(id)` for every deck
 * including a restored one.
 */
export function slicesFor(accountId: string): Slice[] {
  return sliceWords(phraseFor(accountId), accountId);
}

/** The same, for a phrase that is already in hand. Exported for the bench. */
export function sliceWords(words: string[], seedKey: string): Slice[] {
  const secret = bytesOf(words);
  if (!secret) return [];

  const stream = rng(`slices:${seedKey}`);
  // Never zero: a zero coefficient makes that word's slices all equal the word
  // itself, which would print one letter of the phrase in clear on all three
  // pieces. Uniform over 1..255 rather than 0..255 is a rounding error against
  // a leak you can read off the card.
  const coefficients = Array.from({ length: LENGTH }, () => stream.int(1, 255));
  const tag = tagOf(words);

  return Array.from({ length: TOTAL }, (_, i) => {
    const x = i + 1;
    const payload = secret.map((byte, at) => byte ^ mul(coefficients[at], x));
    return {
      x,
      threshold: THRESHOLD,
      total: TOTAL,
      text: `Y1.${THRESHOLD}of${TOTAL}.${x}.${group(encode(payload))}.${tag}`,
    };
  });
}

// ── Reading them back ────────────────────────────────────────────────────────

export interface ParsedSlice {
  raw: string;
  x: number;
  threshold: number;
  total: number;
  payload: number[];
  tag: string;
}

/**
 * One slice string, checked for shape only.
 *
 * Case and spacing are the typist's business: a slice read off a card into a
 * phone arrives lowercase as often as not, and the dashes are there to be read
 * rather than to be meaningful.
 */
export function parseSlice(text: string): ParsedSlice | null {
  const clean = text.trim().toUpperCase().replace(/\s+/g, '');
  const parts = clean.split('.');
  if (parts.length !== 5) return null;

  const [version, split, xs, body, tag] = parts;
  if (version !== 'Y1') return null;

  const shape = /^(\d+)OF(\d+)$/.exec(split);
  if (!shape) return null;
  const threshold = Number(shape[1]);
  const total = Number(shape[2]);
  if (threshold < 2 || total < threshold) return null;

  const x = Number(xs);
  if (!Number.isInteger(x) || x < 1 || x > total) return null;

  const payload = decode(body.replace(/-/g, ''), LENGTH);
  if (!payload) return null;
  if (tag.length !== 4 || [...tag].some((ch) => !ALPHABET.includes(ch))) return null;

  return { raw: clean, x, threshold, total, payload, tag };
}

/** Why a slice cannot join the ones already typed in. */
export type SliceIssue = 'duplicate' | 'mismatch' | 'split';

export function checkSlice(next: ParsedSlice, have: ParsedSlice[]): SliceIssue | null {
  const first = have[0];
  if (!first) return null;
  if (next.threshold !== first.threshold || next.total !== first.total) return 'split';
  // The tag is what catches slices of two different decks in one drawer.
  if (next.tag !== first.tag) return 'mismatch';
  if (have.some((s) => s.x === next.x)) return 'duplicate';
  return null;
}

/**
 * The phrase, back out of enough slices.
 *
 * Lagrange interpolation at x = 0, which for two points is a line through
 * them: subtraction is XOR here, so the weights are x₂/(x₁⊕x₂) and
 * x₁/(x₁⊕x₂). Returns null rather than nonsense for slices that do not
 * belong together — the tag over the recombined words is what decides, so a
 * single corrupted character fails here rather than two screens later.
 */
export function combine(slices: ParsedSlice[]): string[] | null {
  const need = slices[0]?.threshold ?? THRESHOLD;
  if (slices.length < need) return null;
  const use = slices.slice(0, need);
  if (new Set(use.map((s) => s.x)).size !== use.length) return null;

  const secret: number[] = [];
  for (let at = 0; at < LENGTH; at += 1) {
    let byte = 0;
    for (const point of use) {
      // The product of x over the other points, divided by the differences.
      let weight = 1;
      for (const other of use) {
        if (other.x === point.x) continue;
        weight = mul(weight, mul(other.x, inv(point.x ^ other.x)));
      }
      byte ^= mul(point.payload[at], weight);
    }
    secret.push(byte);
  }

  if (secret.some((byte) => byte >= WORDS.length)) return null;
  const words = secret.map((byte) => WORDS[byte]);
  return tagOf(words) === use[0].tag ? words : null;
}
