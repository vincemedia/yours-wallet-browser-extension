import { rng } from '@/lib/rng';

/**
 * The twelve words.
 *
 * One module because there are now two ends to the same rope: the backup
 * screen shows a deck's phrase, and the restore screen takes one back. Those
 * two disagreeing — a different word list, a different order, a different
 * idea of what counts as valid — is the one bug in this feature that nobody
 * would find until they needed it most.
 *
 * Nothing here is a key. A real wallet draws from the 2048-word BIP-39 list
 * and the last word carries a checksum over the rest, so a phrase with a typo
 * in it is rejected before anything is derived from it. This prototype has a
 * house list of twenty-four and no checksum, because the point of the screens
 * is the handling — the paste, the numbered fields, the word that is not a
 * word, the deck that comes back — and a real derivation behind it would make
 * a demo that cannot be reset.
 */

export const LENGTH = 12;

export const WORDS = [
  'bamboo',
  'lantern',
  'marble',
  'signal',
  'orchard',
  'kindle',
  'velvet',
  'harbour',
  'cipher',
  'tundra',
  'ember',
  'quartz',
  'willow',
  'beacon',
  'thimble',
  'cobalt',
  'ravine',
  'almond',
  'glider',
  'pewter',
  'saffron',
  'nimbus',
  'fathom',
  'juniper',
];

const KNOWN = new Set(WORDS);

/**
 * A deck's phrase.
 *
 * Drawn without replacement so no word repeats, seeded on the deck so the
 * words a collector wrote down last month are the words on screen today.
 */
export function phraseFor(accountId: string): string[] {
  const r = rng(`phrase:${accountId}`);
  const pool = [...WORDS];
  return Array.from({ length: LENGTH }, () => pool.splice(r.int(0, pool.length - 1), 1)[0]);
}

/** In the list. Case and stray spaces are the typist's business, not yours. */
export function isSeedWord(word: string): boolean {
  return KNOWN.has(word.trim().toLowerCase());
}

/**
 * What a part-typed word could become.
 *
 * Exact match first and then the rest alphabetically, so the list under a
 * field does not reorder itself while somebody is reading it.
 */
export function completions(prefix: string, limit = 4): string[] {
  const p = prefix.trim().toLowerCase();
  if (!p) return [];
  return WORDS.filter((w) => w.startsWith(p))
    .sort((a, b) => (a === p ? -1 : b === p ? 1 : a.localeCompare(b)))
    .slice(0, limit);
}

/**
 * Words out of pasted text.
 *
 * Collectors paste phrases out of everything: a password manager, a notes app,
 * a numbered list, a photo of a card read back by hand. So anything that is
 * not a letter separates words, and the numbers people paste along with them
 * are dropped rather than taken for words.
 */
export function readPhrase(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

export interface PhraseCheck {
  /** Twelve words, all of them in the list. */
  ok: boolean;
  /** Indices still empty. */
  blank: number[];
  /** Indices holding something that is not a word in the list. */
  unknown: number[];
}

export function checkPhrase(words: string[]): PhraseCheck {
  const blank: number[] = [];
  const unknown: number[] = [];
  for (let i = 0; i < LENGTH; i += 1) {
    const word = (words[i] ?? '').trim().toLowerCase();
    if (!word) blank.push(i);
    else if (!KNOWN.has(word)) unknown.push(i);
  }
  return { ok: !blank.length && !unknown.length, blank, unknown };
}

/** One canonical string for a phrase, for hashing and comparing. */
export function seedOf(words: string[]): string {
  return words
    .slice(0, LENGTH)
    .map((w) => w.trim().toLowerCase())
    .join(' ');
}

/**
 * Which of these decks the phrase belongs to, if any.
 *
 * Order counts. Twelve words in the wrong order are a different phrase in
 * every wallet ever shipped, and a restore screen that shrugged at the order
 * would be teaching that they are interchangeable.
 */
export function matchDeck(words: string[], ids: string[]): string | undefined {
  const typed = seedOf(words);
  return ids.find((id) => seedOf(phraseFor(id)) === typed);
}
