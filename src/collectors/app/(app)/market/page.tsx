'use client';

import { useMemo, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { ChevronRight, Flame, Layers, Megaphone, SlidersHorizontal, Sparkles } from 'lucide-react';
import { RarityDot } from '@/components/collectible/trait-mark';
import { CategoryMark } from '@/components/market/category-mark';
import { ExpansionCard } from '@/components/collection/expansion-card';
import { BlindSwapCard } from '@/components/market/blind-swap-card';
import { FeaturedRail } from '@/components/market/featured-rail';
import { StatStrip } from '@/components/market/stat-strip';
import { TrendingRow } from '@/components/market/trending-row';
import { RevealGrid } from '@/components/collectible/reveal-grid';
import { EmptyState } from '@/components/empty-state';
import { FilterPills, type PillSpec } from '@/components/shell/filter-pills';
import { SearchField } from '@/components/shell/search-field';
import { Tint } from '@/components/tint';
import { allCollectibles, getCollection, rarityLabels } from '@/lib/data/collections';
import { askingPrice, trending } from '@/lib/data/market';
import { HEAT, marketFeed, type OnMarket } from '@/lib/market-state';
import { isLive } from '@/lib/data/slots';
import { stories, storyImage, type Story } from '@/lib/data/stories';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { keepVisible, useHidden, useVisibleCollections } from '@/lib/use-hidden';

/**
 * Explore: what is out there, rather than what you have.
 *
 * Reads top to bottom as a magazine does — a featured set, what is moving, two
 * pieces of writing, and then an endless grid of individual pieces for the
 * people who would rather just look. The grid is deliberately last: a wall of
 * two hundred thumbnails is where discovery goes to die if it comes first.
 */
export default function MarketExplore() {
  const account = useAccount();
  const followed = useApp((s) => s.followed);
  const sponsorships = useApp((s) => s.sponsorships);
  const [query, setQuery] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [rarities, setRarities] = useState<string[]>([]);
  const [sort, setSort] = useState<string[]>(['hot']);
  /**
   * What you have bought out of this feed while you have been looking at it.
   *
   * Owning something takes it off the market, so without this the tile would
   * be gone by the time the card finished shrinking back towards it. Held here
   * rather than in the store because it is about this visit: come back
   * tomorrow and the thing is in your collection, which is where it belongs.
   */
  const [taken, setTaken] = useState<ReadonlySet<string>>(() => new Set());

  const hidden = useHidden();
  const shelf = useVisibleCollections();
  const ranked = trending().filter((entry) => !hidden.has(entry.collection.slug));
  // The sets you asked to hear about, where you would be looking for news of
  // them. Same rows as Trending, because they are the same question — what is
  // this worth today — asked of a shorter list you chose.
  const watched = ranked.filter(
    (entry) => account.watchedSlugs.has(entry.collection.slug) || followed.includes(entry.collection.slug),
  );

  /**
   * The rail: what anybody bought, then what we picked.
   *
   * Sponsored first, because that is what somebody paid for and burying it
   * would be taking money for nothing; added to the editorial list rather than
   * replacing it, because a rail that can be bought out entirely is a rail
   * nobody believes. Capacity lives in `lib/data/slots.ts` and is two.
   */
  const bought = sponsorships.filter((s) => s.kind === 'featured' && isLive(s));
  const paid = bought.map((s) => getCollection(s.collection)).filter((c) => c && !hidden.has(c.slug)) as ReturnType<
    typeof getCollection
  >[];

  const picked = useMemo(
    () =>
      ['counterfeit-rares', 'patent-fortress', 'pixelious-sentinels', 'champions']
        .map(getCollection)
        .filter((c) => c && !hidden.has(c.slug)) as ReturnType<typeof getCollection>[],
    [hidden],
  );
  const featured = [...paid, ...picked.filter((c) => !paid.some((p) => p?.slug === c?.slug))];
  const sponsoredSlugs = new Set(paid.map((c) => c?.slug).filter(Boolean) as string[]);

  /** Stories somebody bought, written as stories so one card draws both. */
  const sponsoredStories = sponsorships
    .filter((s) => s.kind === 'story' && isLive(s))
    .map((s) => {
      const c = getCollection(s.collection);
      if (!c || hidden.has(c.slug)) return null;
      return {
        id: s.id,
        kicker: 'Sponsored',
        title: s.headline ?? `${c.name}, worth a look`,
        standfirst: c.description ?? `${c.name}, promoted by ${s.by}.`,
        collection: c.slug,
        imageIndex: 0,
        href: `/collection/${c.slug}`,
        sponsored: true as const,
      };
    })
    .filter(Boolean) as (Story & { sponsored: true })[];

  /**
   * Every release across every set that has them, newest set first. Most sets
   * are one printing and have none; the rail only exists because card games do.
   */
  const withExpansions = shelf.filter((c) => c.expansions?.length);

  /**
   * The grid is a market, not a catalogue.
   *
   * Three things earn a tile: it is for sale, somebody just took it, or
   * somebody is bidding on it. A card nobody is trading belongs in its own
   * set's screen — printing all three hundred of them here is the fastest way
   * to make a marketplace look like a gallery.
   *
   * Yours are left out entirely. What you hold is a tab away, and a feed that
   * quotes your own collection back at you is the market telling you about
   * yourself.
   */
  const market = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = keepVisible(allCollectibles, hidden).filter((item) => {
      if (q && !item.name.toLowerCase().includes(q)) return false;
      if (rarities.length && (!item.rarityLabel || !rarities.includes(item.rarityLabel))) return false;
      if (cats.length) {
        const category = getCollection(item.collection)?.category;
        if (!category || !cats.includes(category)) return false;
      }
      return true;
    });
    return marketFeed(list, account.ownedIds, taken);
  }, [query, cats, rarities, hidden, account.ownedIds, taken]);

  const states = useMemo(() => {
    const by = new Map<string, OnMarket>();
    for (const row of market) by.set(row.item.id, row.market);
    return by;
  }, [market]);

  const feed = useMemo(() => {
    const key = sort[0] ?? 'hot';
    return market
      .map((row) => row.item)
      .sort((a, b) => {
        if (key === 'price-desc') return askingPrice(b) - askingPrice(a);
        if (key === 'price-asc') return askingPrice(a) - askingPrice(b);
        if (key === 'rarity') return a.rank - b.rank;
        // For sale first, then what just went, then what is wanted: the order
        // of how much you can do about it.
        const heat = HEAT[states.get(a.id)!.state] - HEAT[states.get(b.id)!.state];
        return heat || a.rank - b.rank;
      });
  }, [market, states, sort]);

  /**
   * "What's moving" deals one card off each set in turn, so the feed reads as a
   * market rather than as eight collections stacked end to end. Sorting by any
   * single measure puts one set's entire run at the top, which is the fastest
   * way to make a discovery feed look empty.
   */
  const dealt = useMemo(() => {
    if ((sort[0] ?? 'hot') !== 'hot') return feed;
    const piles = new Map<string, typeof feed>();
    for (const item of feed) {
      piles.set(item.collection, [...(piles.get(item.collection) ?? []), item]);
    }
    const out: typeof feed = [];
    const decks = [...piles.values()];
    for (let round = 0; out.length < feed.length; round += 1) {
      let dealtThisRound = false;
      for (const deck of decks) {
        const card = deck[round];
        if (!card) continue;
        out.push(card);
        dealtThisRound = true;
      }
      if (!dealtThisRound) break;
    }
    return out;
  }, [feed, sort]);

  const pills: PillSpec[] = [
    {
      id: 'category',
      label: 'Category',
      icon: Layers,
      options: [...new Set(shelf.map((c) => c.category))].sort().map((c) => ({
        value: c,
        label: c,
        hint: `${shelf.filter((x) => x.category === c).length} sets`,
        art: <CategoryMark category={c} />,
      })),
      selected: cats,
      onChange: setCats,
    },
    {
      id: 'rarity',
      label: 'Rarity',
      icon: Sparkles,
      options: rarityLabels.map((r) => ({
        value: r,
        label: r,
        art: <RarityDot label={r} />,
      })),
      selected: rarities,
      onChange: setRarities,
    },
    {
      id: 'sort',
      label: 'Sort',
      icon: SlidersHorizontal,
      mode: 'single',
      options: [
        { value: 'hot', label: "What's moving" },
        { value: 'rarity', label: 'Rarest first' },
        { value: 'price-desc', label: 'Most expensive' },
        { value: 'price-asc', label: 'Cheapest' },
      ],
      selected: sort,
      onChange: setSort,
    },
  ];

  const counts = {
    sale: market.filter((r) => r.market.state === 'sale').length,
    sniped: market.filter((r) => r.market.state === 'sniped').length,
    wanted: market.filter((r) => r.market.state === 'wanted').length,
  };

  const searching = query.trim().length > 0 || cats.length > 0 || rarities.length > 0;

  return (
    <div className="flex flex-col gap-7 pt-2">
      <div className="flex flex-col gap-2.5">
        <div className="px-4">
          <SearchField value={query} onChange={setQuery} placeholder="Search collections and collectibles" />
        </div>
        <FilterPills
          pills={pills}
          onClear={() => {
            setCats([]);
            setRarities([]);
          }}
        />
      </div>

      {searching ? null : (
        <>
          <div className="px-4">
            <StatStrip />
          </div>

          {featured.length ? (
            <Section title="Featured" href="/promote" hint="Rent a slot">
              <FeaturedRail collections={featured as never} sponsored={sponsoredSlugs} />
            </Section>
          ) : null}

          <Section title="Blind Swap" hint="10¢ a go">
            <div className="px-4">
              <BlindSwapCard />
            </div>
          </Section>

          {withExpansions.length ? (
            <Section title="Expansions" href={`/collection/${withExpansions[0].slug}/expansions`} hint="All of them">
              <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
                {withExpansions.flatMap((c) =>
                  (c.expansions ?? []).map((e) => (
                    <div key={`${c.slug}-${e.slug}`} className="w-[10.5rem] shrink-0 snap-start">
                      <ExpansionCard
                        expansion={e}
                        owned={
                          c.items.filter((item) => item.expansion === e.slug && account.ownedIds.has(item.id)).length
                        }
                        href={`/collection/${c.slug}?expansion=${e.slug}`}
                      />
                    </div>
                  )),
                )}
              </div>
            </Section>
          ) : null}

          <Section title="Trending" href="/market/buy" hint="By volume" id="sets">
            <div className="flex flex-col gap-1.5 px-4">
              {ranked.slice(0, 6).map((entry, i) => (
                <TrendingRow
                  key={entry.collection.slug}
                  rank={i + 1}
                  collection={entry.collection}
                  stats={entry.stats}
                />
              ))}
            </div>
          </Section>

          {watched.length ? (
            <Section title="Following" href="/following" hint={`${watched.length} you watch`}>
              <div className="flex flex-col gap-1.5 px-4">
                {watched.slice(0, 5).map((entry) => (
                  <TrendingRow key={entry.collection.slug} collection={entry.collection} stats={entry.stats} />
                ))}
              </div>
            </Section>
          ) : null}

          {/* The hint says what you get for tapping, not where it came from:
              nobody is here for the desk. */}
          <Section title="Stories" hint={`${stories.length + sponsoredStories.length} reads · what these sets are`}>
            <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
              {sponsoredStories.map((story) => (
                <StoryCard key={story.id} story={story} sponsored />
              ))}
              {stories.map((story) => (
                <StoryCard key={story.id} story={story} />
              ))}
            </div>
          </Section>
        </>
      )}

      <section className="flex flex-col gap-3 px-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[1.05rem] font-bold">{searching ? 'Results' : 'On the market'}</h2>
          <p className="text-[0.72rem] text-muted-foreground tabular-nums">
            {counts.sale} for sale · {counts.sniped} gone · {counts.wanted} wanted
          </p>
        </div>
        {/* The one grid in the app you fall down rather than arrive at, so
            it is the one that tumbles rather than assembling. */}
        {dealt.length ? (
          <RevealGrid
            items={dealt.slice(0, 96)}
            ownedIds={account.ownedIds}
            density={2}
            market={(item) => states.get(item.id)}
            onBuy={(item) => setTaken((was) => new Set(was).add(item.id))}
            tumble
          />
        ) : (
          <EmptyState
            title="Nothing trading here"
            body="Nobody is selling, bidding on or chasing anything that matches. Widen the filters, or put a ceiling on what you are after and let the market come to you."
            action={{ label: 'Your want list', href: '/wants' }}
            compact
          />
        )}
      </section>
    </div>
  );
}

function Section({
  title,
  hint,
  href,
  id,
  children,
}: {
  title: string;
  hint?: string;
  href?: string;
  /** For the stat strip, which links down to the list of sets. */
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex flex-col gap-3 scroll-mt-24">
      <div className="flex items-baseline justify-between gap-2 px-4">
        <h2 className="text-[1.05rem] font-bold">{title}</h2>
        {href ? (
          <Link
            href={href}
            className="flex items-center gap-0.5 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            {hint ?? 'View all'}
            <ChevronRight className="size-3.5" />
          </Link>
        ) : hint ? (
          <p className="text-[0.72rem] text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function StoryCard({ story, sponsored }: { story: Story; sponsored?: boolean }) {
  const collection = getCollection(story.collection);
  return (
    <Tint stops={collection?.palette.stops} intensity={0.8} className="snap-start">
      <Link
        href={story.href}
        className="group block w-[min(72vw,18rem)] shrink-0 overflow-hidden rounded-[1.5rem] bg-[var(--tint-raised)] p-2"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.1rem]">
          <Image
            src={storyImage(story)}
            alt=""
            fill
            sizes="(max-width: 448px) 72vw, 288px"
            className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          {/* Same corner, same size, every time — a label that moves about
              is a label people stop reading. */}
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[0.62rem] font-bold tracking-wide text-white uppercase backdrop-blur-sm">
            {sponsored ? <Megaphone className="size-2.5" /> : <Flame className="size-2.5" />}
            {story.kicker}
          </span>
        </div>
        <div className="px-3 pt-3 pb-3.5">
          <h3 className="text-[1.05rem] leading-tight font-bold text-balance text-[var(--tint-foreground)]">
            {story.title}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-[0.78rem] leading-snug text-pretty text-[var(--tint-muted-foreground)]">
            {story.standfirst}
          </p>
        </div>
      </Link>
    </Tint>
  );
}
