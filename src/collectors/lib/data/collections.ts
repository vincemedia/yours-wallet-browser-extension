import generated from '@/lib/data/collections.generated.json';
import local from '@/lib/data/local-collections.generated.json';
import handcash from '@/lib/data/handcash.generated.json';
import foxes from '@/lib/data/foxes.generated.json';
// Mutually imported with this file, deliberately: the catalogue has to know
// how to resolve a fox it never downloaded, and the fox maker has to read the
// twenty it did. Nothing is called at module scope on either side, so the
// cycle resolves before anybody asks a question.
import { foxAt, foxIndex } from '@/lib/data/foxes';
import { rankIn } from '@/lib/data/rarity';
import type { Collectible, Collection, Expansion, Trait, TraitStat } from '@/lib/types';

/**
 * The shipped catalogue: seven collections pulled off the 1Sat indexer plus two
 * carried over from the Primate Cash wallet, normalised into one shape and
 * annotated with the things a collector actually sorts by — trait rarity and a
 * rank within the set.
 *
 * Each collection is as large as what we downloaded. Nothing here quotes a
 * total it has no artwork for.
 */

/** Editorial metadata — the parts of a set that are not on chain. */
const SHELF: Record<
  string,
  {
    category: string;
    released: string;
    display?: string;
    site?: string;
    /** The run each card in the set was printed in. Omitted means 1/1. */
    editions?: number;
  }
> = {
  'twetch-survivors': {
    category: 'Profile pictures',
    released: '2024-04-17',
    site: 'https://twetch.com',
  },
  'patent-fortress': {
    category: 'Post-Bitcoin art',
    released: '2025-02-09',
    display: 'The Patent Fortress',
  },
  'satoshi-sparks': {
    category: 'Utility',
    released: '2025-06-02',
    display: 'Satoshi Sparks',
  },
  'pixelious-sentinels': { category: '3D', released: '2025-08-21' },
  // Three tiers on chain, one membership set on a shelf. Editions of five,
  // which is what makes a tier something to be partway through.
  'hc-play': { category: '3D', released: '2025-04-02', editions: 5 },
  'hc-play-pro': { category: '3D', released: '2025-04-02', editions: 5 },
  'hc-play-elite': { category: '3D', released: '2025-04-02', editions: 5 },
  'grand-tardinians': { category: 'Generative', released: '2023-11-04' },
  'otherworldly-packs': {
    category: 'Trading cards',
    released: '2025-09-30',
    display: 'Otherworldly Card Packs',
  },
  'generation-4': { category: 'Trading cards', released: '2025-10-06' },
  'generation-3': { category: 'Trading cards', released: '2024-11-12' },
  'elemental-warfare': { category: 'Trading cards', released: '2026-03-18' },
  'beasts-of-blossom': { category: 'Trading cards', released: '2024-04-09' },
  'genesis-edition': { category: 'Trading cards', released: '2023-05-18' },
  'holiday-edition': { category: 'Trading cards', released: '2023-12-01' },
  'pixel-foxes': { category: 'Profile pictures', released: '2024-06-28' },
  'frog-cartel': { category: 'Profile pictures', released: '2022-03-14' },
  'apu-cartel': { category: 'Profile pictures', released: '2022-08-30' },
  'rare-sirloins': { category: 'Generative', released: '2022-06-07' },
  'planetary-squares': { category: 'Generative', released: '2021-11-19' },
  'slurp-juice': { category: 'Consumables', released: '2022-01-25' },
  // A printed set rather than a run of singles: every card was issued 218
  // times, which is what makes finishing it a thing somebody can actually do.
  'counterfeit-rares': { category: 'Memes', released: '2025-10-24', editions: 218 },
  passes: { category: 'Passes', released: '2023-04-22' },
};

/**
 * How much a stated rarity is worth when a set has no traits to count. Values
 * are deliberately spread so a Mythic in a five-tier set never ties with a Rare
 * in a three-tier one.
 */
const RARITY_WEIGHT: Record<string, number> = {
  common: 1,
  uncommon: 2.2,
  rare: 4,
  'super rare': 7,
  epic: 9,
  legendary: 14,
  // Twetch's sets put Exotic above Legendary, which is unusual enough to be
  // worth honouring rather than flattening into the ladder everyone else uses.
  exotic: 17,
  mythic: 20,
  mythical: 20,
  diamond: 28,
  // the two local sets speak their own language
  counterfeit: 6,
  ticket: 2,
  credential: 5,
  award: 12,
  gold: 6,
  platinum: 10,
};

export function rarityWeight(label: string | null | undefined): number {
  if (!label) return 1;
  return RARITY_WEIGHT[label.toLowerCase()] ?? 3;
}

type RawCollection =
  | (typeof generated)[number]
  | (typeof local)[number]
  | (typeof handcash)[number]
  | (typeof foxes)[number];

/** Traits arrive in three shapes across these sets; flatten them to one. */
function normaliseTraits(raw: unknown): Trait[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((t): Trait[] => {
    if (!t || typeof t !== 'object') return [];
    const r = t as Record<string, unknown>;
    const name = typeof r.name === 'string' ? r.name : null;
    if (!name) return [];
    // Grand Tardinians nest the value inside a described sub-object.
    if (r.details && typeof r.details === 'object') {
      const d = r.details as { name?: string; description?: string };
      return [
        {
          name,
          value: d.name ?? 'Unknown',
          details: { name: d.name ?? 'Unknown', description: d.description ?? '' },
        },
      ];
    }
    const value = r.value;
    if (typeof value !== 'string' && typeof value !== 'number') return [];
    return [
      {
        name,
        value,
        displayType: typeof r.displayType === 'string' ? r.displayType : undefined,
      },
    ];
  });
}

const traitKey = (t: Trait) => `${t.name}\u0000${t.value}`;

/**
 * Measured frequencies, where a set shipped them. The build writes them as
 * ordered pairs so the file reads as a tally; the app wants a lookup.
 */
function traitShares(raw: unknown): Collection['traitShares'] {
  const pools = (raw as { traitPools?: Record<string, [string, number][]> }).traitPools;
  if (!pools) return undefined;
  return Object.fromEntries(Object.entries(pools).map(([name, values]) => [name, Object.fromEntries(values)]));
}

function build(): { collections: Collection[]; byId: Map<string, Collectible> } {
  const raws = [...generated, ...local, ...handcash, ...foxes] as RawCollection[];
  const collections: Collection[] = [];
  const byId = new Map<string, Collectible>();

  /**
   * Two of these sets use the same stock mark as their collection image, which
   * means that image identifies neither of them. Where a cover is shared, cards
   * front the set with its own best artwork instead; the set's own header keeps
   * the official cover, where there is room to be literal about it.
   */
  const coverUses = new Map<string, number>();
  for (const raw of raws) {
    const hash = (raw as { coverHash?: string }).coverHash ?? raw.slug;
    coverUses.set(hash, (coverUses.get(hash) ?? 0) + 1);
  }

  for (const raw of raws) {
    const shelf = SHELF[raw.slug] ?? { category: 'Collectibles', released: '2025-01-01' };

    const items: Collectible[] = raw.items.map((item) => {
      const r = item as Record<string, unknown>;
      return {
        id: String(r.outpoint),
        collection: raw.slug,
        name: typeof r.name === 'string' && r.name ? r.name : `#${r.mintNumber ?? '?'}`,
        shortName: '',
        num: typeof r.num === 'string' ? r.num : null,
        mintNumber: typeof r.mintNumber === 'string' ? r.mintNumber : null,
        rarityLabel: typeof r.rarityLabel === 'string' ? r.rarityLabel : null,
        traits: normaliseTraits(r.traits),
        palette: r.palette as Collectible['palette'],
        image: String(r.image),
        thumb: String(r.thumb),
        width: Number(r.width),
        height: Number(r.height),
        issuer: typeof r.issuer === 'string' ? r.issuer : undefined,
        venue: typeof r.venue === 'string' ? r.venue : undefined,
        serial: typeof r.serial === 'string' ? r.serial : undefined,
        contract: typeof r.contract === 'string' ? r.contract : undefined,
        url: typeof r.url === 'string' ? r.url : undefined,
        attained: typeof r.attained === 'string' ? r.attained : undefined,
        validThrough: typeof r.validThrough === 'string' ? r.validThrough : undefined,
        model: typeof r.model === 'string' ? r.model : undefined,
        kind: r.kind as Collectible['kind'],
        status: r.status as Collectible['status'],
        physical: r.physical as Collectible['physical'],
        editions: shelf.editions,
        rank: 0,
        rarityScore: 0,
      };
    });

    // Trait frequency within this set, which is what "rare" actually means here.
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const t of item.traits) {
        counts.set(traitKey(t), (counts.get(traitKey(t)) ?? 0) + 1);
      }
    }

    for (const item of items) {
      const fromTraits = item.traits.reduce((sum, t) => {
        const share = (counts.get(traitKey(t)) ?? 1) / items.length;
        return sum + 1 / share;
      }, 0);
      // A set with no traits still has to rank: fall back to the stated rarity,
      // then to mint order, so the first minted edges out the thousandth.
      const mint = Number(item.mintNumber ?? 0);
      const fromMint = mint > 0 ? 1 / Math.sqrt(mint) : 0;
      item.rarityScore = fromTraits + rarityWeight(item.rarityLabel) + fromMint;
    }

    [...items]
      .sort((a, b) => b.rarityScore - a.rarityScore || a.name.localeCompare(b.name))
      .forEach((item, i) => {
        item.rank = i + 1;
      });

    // A set we hold a sample of ranks against the mint, not against the sample.
    // Twenty foxes cannot produce a "1st of 1,000,000", and the twenty have to
    // land on the same scale as the ones made later or a grid sorted by rarity
    // puts all the real ones first for no reason anybody can see.
    const shares = traitShares(raw);
    const supply = (raw as { supply?: number }).supply;
    if (shares && supply) {
      for (const item of items) item.rank = rankIn(item.traits, shares, supply);
    }

    for (const item of items) byId.set(item.id, item);

    // Grids crop to a single ratio per set rather than per item, so a row never
    // steps. Trading cards are portrait and avatars are square; forcing either
    // into the other's box is the difference between a card and a crop of one.
    const ratios = items.map((i) => i.width / i.height).sort((a, b) => a - b);
    const median = ratios[Math.floor(ratios.length / 2)] ?? 1;
    const aspect = median < 0.85 ? 'portrait' : median > 1.2 ? 'landscape' : 'square';

    // "The Patent Fortress - #01 Keys" inside The Patent Fortress is a label
    // with its own context repeated back at it. Strip the set's name where an
    // item leads with it, and keep whatever is left.
    const prefix = (shelf.display ?? raw.name).toLowerCase();
    for (const item of items) {
      const lower = item.name.toLowerCase();
      if (lower.startsWith(prefix) && item.name.length > prefix.length + 2) {
        item.shortName = item.name
          .slice(prefix.length)
          .replace(/^[\s\-–—:·]+/, '')
          .trim();
      } else {
        item.shortName = item.name;
      }
    }

    const coverHash = (raw as { coverHash?: string }).coverHash ?? raw.slug;
    const genericCover = (coverUses.get(coverHash) ?? 1) > 1;
    // The most defining item, not the first minted.
    const signature = [...items].sort((a, b) => a.rank - b.rank)[0];

    collections.push({
      slug: raw.slug,
      outpoint: raw.outpoint,
      aspect,
      cardArt: genericCover
        ? {
            image: signature.image,
            thumb: signature.thumb,
            width: signature.width,
            height: signature.height,
          }
        : (raw.cover as Collection['cover']),
      /** One rarity for the whole set carries no information; hide the chip. */
      uniformRarity: new Set(items.map((i) => i.rarityLabel).filter(Boolean)).size <= 1,
      name: shelf.display ?? raw.name,
      description: raw.description,
      app: raw.app,
      site: shelf.site ?? null,
      royalties: (raw as { royalties?: string | null }).royalties ?? null,
      cover: raw.cover as Collection['cover'],
      // Tint follows the card art for the same reason it fronts it: a stock
      // mark two sets share tells you nothing about either of them.
      palette: genericCover ? signature.palette : (raw.palette as Collection['palette']),
      distinctArtwork: raw.distinctArtwork,
      items,
      supply,
      traitShares: shares,
      released: shelf.released,
      category: shelf.category,
    });
  }

  return { collections: fold(collections), byId };
}

/**
 * Sets that are really one set.
 *
 * Champions TCG mints each expansion as its own collection on chain, which is
 * correct for the chain and wrong for a shelf: nobody collects seven things,
 * they collect Champions. The expansions are folded into one collection whose
 * items remember where they came from, and the releases survive as metadata a
 * screen can be built out of.
 *
 * Order is release order. The code is what a card prints in its corner, and it
 * is what the expansion tiles are labelled with.
 */
const SERIES: {
  slug: string;
  name: string;
  category: string;
  description: string;
  /** Where the project lives, for a set whose publisher has a site. */
  site?: string;
  /** The series' own mark, which is not any one expansion's. */
  cover: { image: string; thumb: string; width: number; height: number };
  members: { slug: string; name: string; code: string; logo?: string }[];
}[] = [
  {
    slug: 'champions',
    name: 'Champions of Otherworldly Magic',
    category: 'Trading cards',
    description:
      'A trading card game minted one expansion at a time since 2023. Every card is an ordinal, every pack is a pack, and the set you are missing is always the one before the one you are collecting.',
    site: 'https://championstcg.com',
    cover: {
      image: '/expansions/champions.webp',
      thumb: '/expansions/champions-thumb.webp',
      width: 1024,
      height: 1024,
    },
    members: [
      { slug: 'genesis-edition', name: 'Genesis Edition', code: 'GEN' },
      { slug: 'holiday-edition', name: 'Holiday Edition', code: 'HOL' },
      { slug: 'beasts-of-blossom', name: 'Beasts of Blossom', code: 'BOB' },
      { slug: 'generation-3', name: 'Generation 3', code: 'GEN3' },
      { slug: 'otherworldly-packs', name: 'Generation 3 Packs', code: 'PACK' },
      { slug: 'generation-4', name: 'Generation 4', code: 'GEN4' },
      {
        slug: 'elemental-warfare',
        name: 'Elemental Warfare',
        code: 'GEN5',
        logo: '/expansions/elemental-warfare.webp',
      },
    ],
  },
  {
    slug: 'twetch',
    name: 'Twetch',
    category: 'Profile pictures',
    description:
      'Everything minted by Twetch, the social network that paid you to post. Seven drops across two years, from the frogs that started it to a run of hoodies you can have posted to you. One shelf here, six collections and a survivor list on chain.',
    site: 'https://twetch.com',
    cover: {
      image: '/expansions/twetch.webp',
      thumb: '/expansions/twetch-thumb.webp',
      width: 1024,
      height: 1024,
    },
    members: [
      { slug: 'planetary-squares', name: 'Planetary Squares', code: 'SQR' },
      { slug: 'slurp-juice', name: 'Slurp Juice', code: 'JUICE' },
      { slug: 'frog-cartel', name: 'Frog Cartel', code: 'FROG' },
      { slug: 'rare-sirloins', name: 'Rare Sirloins', code: 'MEAT' },
      { slug: 'apu-cartel', name: 'Apu Cartel', code: 'APU' },
      { slug: 'twetch-survivors', name: 'Twetch Survivors', code: 'SURV' },
      { slug: 'cozy-hoodies', name: 'Cozy Hoodies', code: 'COZY' },
    ],
  },
  {
    slug: 'handcash',
    name: 'HandCash',
    category: '3D',
    description:
      'HC PLAY: three tiers of membership card, minted as three collections on chain and collected as one thing. Each tier is a glTF model rather than a picture of one, which makes these the only items here you can turn over.',
    site: 'https://handcash.io',
    cover: {
      image: '/collectibles/handcash-hc-play-elite.webp',
      thumb: '/collectibles/handcash-hc-play-elite-thumb.webp',
      width: 1200,
      height: 1200,
    },
    members: [
      { slug: 'hc-play-elite', name: 'HC PLAY ELITE', code: 'ELITE' },
      { slug: 'hc-play-pro', name: 'HC PLAY PRO', code: 'PRO' },
      { slug: 'hc-play', name: 'HC PLAY', code: 'PLAY' },
    ],
  },
];

/** A logo file, measured the way the artwork is: wide, and its own shape. */
const LOGO_SIZE = { width: 880, height: 500 };

function fold(collections: Collection[]): Collection[] {
  const bySlug = new Map(collections.map((c) => [c.slug, c]));
  const merged: Collection[] = [];
  const absorbed = new Set<string>();

  for (const series of SERIES) {
    const parts = series.members
      .map((m) => ({ meta: m, set: bySlug.get(m.slug) }))
      .filter((p): p is { meta: (typeof series.members)[number]; set: Collection } => Boolean(p.set));
    if (parts.length < 2) continue;

    const items: Collectible[] = [];
    const expansions: Expansion[] = [];

    for (const { meta, set } of parts) {
      absorbed.add(set.slug);
      for (const item of set.items) {
        item.collection = series.slug;
        item.expansion = meta.slug;
        items.push(item);
      }
      expansions.push({
        slug: meta.slug,
        name: meta.name,
        code: meta.code,
        released: set.released,
        logo: meta.logo ? { image: meta.logo, thumb: meta.logo, ...LOGO_SIZE } : undefined,
        art: set.cardArt,
        palette: set.palette,
        count: set.items.length,
      });
    }

    // Rank across the whole shelf, not within each release: "second rarest of
    // 137" is the sentence a collector of Champions is actually in.
    [...items]
      .sort((a, b) => b.rarityScore - a.rarityScore || a.name.localeCompare(b.name))
      .forEach((item, i) => {
        item.rank = i + 1;
      });

    const newest = parts[parts.length - 1].set;
    const ratios = items.map((i) => i.width / i.height).sort((a, b) => a - b);
    const median = ratios[Math.floor(ratios.length / 2)] ?? 1;

    merged.push({
      slug: series.slug,
      outpoint: newest.outpoint,
      aspect: median < 0.85 ? 'portrait' : median > 1.2 ? 'landscape' : 'square',
      uniformRarity: new Set(items.map((i) => i.rarityLabel).filter(Boolean)).size <= 1,
      name: series.name,
      description: series.description,
      app: newest.app,
      royalties: newest.royalties,
      cover: series.cover,
      site: series.site ?? null,
      cardArt: newest.cardArt,
      palette: newest.palette,
      distinctArtwork: parts.reduce((n, p) => n + p.set.distinctArtwork, 0),
      items,
      expansions: [...expansions].reverse(),
      released: parts[0].set.released,
      category: series.category,
    });
  }

  // In place of the first one absorbed, so the shelf does not reshuffle.
  const out: Collection[] = [];
  let placed = false;
  for (const c of collections) {
    if (!absorbed.has(c.slug)) {
      out.push(c);
      continue;
    }
    if (!placed) {
      out.push(...merged);
      placed = true;
    }
  }
  return out;
}

const { collections: COLLECTIONS, byId: BY_ID } = build();

export const collections = COLLECTIONS;

export const collectionBySlug = new Map(COLLECTIONS.map((c) => [c.slug, c]));

export function getCollection(slug: string): Collection | undefined {
  return collectionBySlug.get(slug);
}

/**
 * Everything in a set, by the slug it has or the slug it used to have.
 *
 * Folding a series renames its members' home: Twetch Survivors is an expansion
 * of `twetch` now, and `collectionBySlug` has never heard of it. Anything
 * holding a slug from before the fold — a seeded holding, a hand-written pick —
 * asks here and gets the same items back.
 */
/**
 * Whether a set is worth trying to finish.
 *
 * A 1/1 set has exactly one of each card in the world, most of them held by
 * somebody with no reason to sell — so offering to "fill the gaps" in one is
 * offering something the market cannot deliver. Printed sets are different:
 * there are 218 of each Counterfeit Rare, and three of them are listed right
 * now.
 */
export function isPrinted(collection: Collection): boolean {
  return (collection.items[0]?.editions ?? 1) > 1;
}

export function itemsIn(slug: string): Collectible[] {
  const set = collectionBySlug.get(slug);
  if (set) return set.items;
  const parent = COLLECTIONS.find((c) => c.expansions?.some((e) => e.slug === slug));
  return parent ? parent.items.filter((i) => i.expansion === slug) : [];
}

export function getCollectible(id: string): Collectible | undefined {
  const known = BY_ID.get(id);
  if (known) return known;
  // Pixel Foxes are a million and we hold twenty. Anything the app has a
  // reference to but no record of is one of the ones made on the way past.
  const index = foxIndex(id);
  return index === null ? undefined : foxAt(index);
}

/**
 * How big a set is, as opposed to how much of it we shipped. Everything that
 * prints "x of y" wants this; only the code that walks `items` wants the other.
 */
export function collectionSize(collection: Collection): number {
  return collection.supply ?? collection.items.length;
}

export const allCollectibles: Collectible[] = COLLECTIONS.flatMap((c) => c.items);

export const categories = [...new Set(COLLECTIONS.map((c) => c.category))].sort();

/**
 * The universal ladder, commonest first. Everything else is a label one set
 * invented for itself.
 */
const LADDER = [
  'common',
  'normal',
  'uncommon',
  'rare',
  'super rare',
  'epic',
  'legendary',
  'exotic',
  'mythic',
  'mythical',
  'diamond',
];

/**
 * Every rarity label in use: the ladder in order, then the set-specific ones.
 *
 * Sorting the lot by weight alone drops "Ticket" between Common and Uncommon
 * and "Platinum" between Epic and Legendary, which reads as a ladder with
 * rungs missing. A pass is not a rung — it is a different kind of thing that
 * happens to have a rarity — so the two groups are kept apart and each is
 * ordered within itself.
 */
export const rarityLabels = (() => {
  const all = [...new Set(allCollectibles.map((i) => i.rarityLabel).filter(Boolean) as string[])];
  const rung = (label: string) => LADDER.indexOf(label.toLowerCase());
  const byWeight = (a: string, b: string) => rarityWeight(a) - rarityWeight(b);
  return [
    ...all.filter((l) => rung(l) >= 0).sort((a, b) => rung(a) - rung(b)),
    ...all.filter((l) => rung(l) < 0).sort(byWeight),
  ];
})();

const TRAIT_STATS = new Map<string, TraitStat[]>();

/** Trait frequencies for a collection, rarest first. */
export function traitStats(slug: string): TraitStat[] {
  const cached = TRAIT_STATS.get(slug);
  if (cached) return cached;
  const collection = collectionBySlug.get(slug);
  if (!collection) return [];
  const counts = new Map<string, { name: string; value: string; count: number }>();
  for (const item of collection.items) {
    for (const t of item.traits) {
      const key = traitKey(t);
      const entry = counts.get(key) ?? { name: t.name, value: String(t.value), count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  // Where the mint was measured, a value's rarity is what the mint says, not
  // what twenty downloads happen to show.
  const measured = collection.traitShares;
  const stats = (
    measured
      ? Object.entries(measured).flatMap(([name, values]) => {
          const total = Object.values(values).reduce((a, b) => a + b, 0) || 1;
          return Object.entries(values).map(([value, count]) => ({
            name,
            value,
            count,
            share: count / total,
          }));
        })
      : [...counts.values()].map((e) => ({
          ...e,
          share: e.count / collection.items.length,
        }))
  ).sort((a, b) => a.share - b.share);
  TRAIT_STATS.set(slug, stats);
  return stats;
}

/** How rare each of one item's traits is within its set. */
export function traitsWithRarity(item: Collectible): (Trait & { share: number })[] {
  const stats = traitStats(item.collection);
  return item.traits.map((t) => ({
    ...t,
    share: stats.find((s) => s.name === t.name && s.value === String(t.value))?.share ?? 1,
  }));
}

/** Distinct trait names in a collection, for the filter sheet. */
export function traitNames(slug: string): string[] {
  return [...new Set(traitStats(slug).map((s) => s.name))];
}

/**
 * The trait dimensions worth a pill, best first.
 *
 * Generation 4 carries twelve attributes and a row of twelve pills is not a
 * filter bar, it is a scroll. Ranked by how usefully a dimension cuts the set:
 * one that splits it into three or four groups of real size is worth a pill,
 * one with a single value for everything (Generation: 4) or a different value
 * for every item (Champion Number) is worth none.
 */
export function topTraitNames(slug: string, limit = 3): string[] {
  const stats = traitStats(slug);
  // The counts are whatever the stats were measured over — twenty items, or
  // three thousand foxes. Normalising against their own sum keeps the entropy
  // comparable either way.
  const byName = new Map<string, number[]>();
  for (const stat of stats) {
    byName.set(stat.name, [...(byName.get(stat.name) ?? []), stat.count]);
  }

  return [...byName.entries()]
    .map(([name, counts]) => {
      const values = counts.length;
      const size = counts.reduce((a, b) => a + b, 0) || 1;
      if (values < 2 || values > size * 0.6) return { name, score: -1 };
      // Shannon entropy: highest when the groups are many and evenly sized.
      const entropy = counts.reduce((sum, c) => {
        const p = c / size;
        return sum - p * Math.log2(p);
      }, 0);
      return { name, score: entropy };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.name);
}
