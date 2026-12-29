'use client';
import { copyDemo, demoLink } from '@/lib/demo-links';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { notFound, useRouter, useSearchParams } from '@/navigation';
import { toast } from 'sonner';
import {
  BookOpen,
  Eye,
  Copy,
  EyeOff,
  Heart,
  HeartOff,
  Info,
  Layers,
  LayoutGrid,
  Link2,
  MoreHorizontal,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from 'lucide-react';
import { Binder } from '@/components/collectible/binder';
import { CoachMark } from '@/components/coach-mark';
import { CollectionSheet } from '@/components/collection/collection-sheet';
import { ExpansionBanner } from '@/components/collection/expansion-banner';
import { SetMarket } from '@/components/collection/set-market';
import { OverflowSheet } from '@/components/collectible/overflow-sheet';
import { FillGapsSheet } from '@/components/collection/fill-gaps-sheet';
import { squareArt, Thumb } from '@/components/collectible/thumb';
import { RevealGrid } from '@/components/collectible/reveal-grid';
import { ProgressRing } from '@/components/progress-ring';
import { FilterPills, type PillSpec } from '@/components/shell/filter-pills';
import { markCarriesValue, RarityDot, TraitMark } from '@/components/collectible/trait-mark';
import { ReadMore } from '@/components/read-more';
import { Screen } from '@/components/shell/screen';
import { SearchField } from '@/components/shell/search-field';
import { Tint, TintWash } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { collectionSize, getCollection, isPrinted, topTraitNames, traitStats } from '@/lib/data/collections';
import { useFollow } from '@/lib/use-follow';
import { foxPage } from '@/lib/data/foxes';
import { askingPrice, marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact, formatShare, formatUsd, ordinal, shortOutpoint } from '@/lib/format';
import { valueOf } from '@/lib/portfolio';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * One collection.
 *
 * The whole screen takes the set's colours — this is the first place the tint
 * engine gets a full page to itself, and the step from the neutral Collection
 * tab into a set that is unmistakably *this* set is the transition the product
 * is built around.
 *
 * Items you do not own are shown alongside the ones you do, dimmed. A set is a
 * thing to finish.
 */
export default function CollectionDetail({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const collection = getCollection(slug);
  const account = useAccount();
  const density = useApp((s) => s.view.density);
  const setDensity = useApp((s) => s.setDensity);
  const followed = useApp((s) => s.followed);
  const follow = useFollow();

  const [query, setQuery] = useState('');
  const [rarities, setRarities] = useState<string[]>([]);
  const [traits, setTraits] = useState<Record<string, string[]>>({});
  const [owned, setOwned] = useState<string[]>(['all']);
  const [sort, setSort] = useState<string[]>(['rarity']);
  const [binder, setBinder] = useState(false);
  const [menu, setMenu] = useState(false);
  const [about, setAbout] = useState(false);
  const [filling, setFilling] = useState(false);
  // A set too large to download is also too large to hold in memory. The grid
  // asks for the window it is showing and nothing else, and grows it when the
  // bottom comes into view.
  const [shown, setShown] = useState(PAGE);
  const router = useRouter();
  // The expansions screen hands the filter over in the URL, so arriving from a
  // tile and arriving from a bookmark land in exactly the same place.
  const fromUrl = useSearchParams().get('expansion');
  const [expansions, setExpansions] = useState<string[]>(fromUrl ? [fromUrl] : []);

  const stats = marketStats(slug);
  const supply = collection?.supply ?? 0;
  const hiddenSets = useApp((s) => s.hidden);
  // A set is a thing to finish, unless you have said otherwise in Settings.
  const showMissing = useApp((s) => s.showMissing);
  const toggleHidden = useApp((s) => s.toggleHidden);
  const isHidden = hiddenSets.includes(slug);

  const ownedItems = useMemo(
    () => collection?.items.filter((i) => account.ownedIds.has(i.id)) ?? [],
    [collection, account],
  );

  /**
   * Everything the grid is allowed to consider. For a set we hold whole that is
   * the set; for Pixel Foxes it is however far down the million we have been
   * asked to go, made one page at a time.
   */
  const pool = useMemo(
    () => (supply ? foxPage(0, Math.min(shown, supply)) : (collection?.items ?? [])),
    [supply, shown, collection],
  );

  const visible = useMemo(() => {
    if (!collection) return [];
    const q = query.trim().toLowerCase();
    const list = pool.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q)) return false;
      if (rarities.length && (!item.rarityLabel || !rarities.includes(item.rarityLabel))) return false;
      if (expansions.length && (!item.expansion || !expansions.includes(item.expansion))) return false;
      const has = account.ownedIds.has(item.id);
      if (!showMissing && !has) return false;
      if (owned[0] === 'owned' && !has) return false;
      if (owned[0] === 'missing' && has) return false;
      for (const [name, values] of Object.entries(traits)) {
        if (!values.length) continue;
        const match = item.traits.some((t) => t.name === name && values.includes(String(t.value)));
        if (!match) return false;
      }
      return true;
    });
    const key = sort[0] ?? 'rarity';
    return [...list].sort((a, b) => {
      if (key === 'name') return a.name.localeCompare(b.name);
      if (key === 'price-asc') return askingPrice(a) - askingPrice(b);
      if (key === 'price-desc') return askingPrice(b) - askingPrice(a);
      if (key === 'mint') return Number(a.mintNumber ?? 0) - Number(b.mintNumber ?? 0);
      return a.rank - b.rank;
    });
  }, [collection, pool, query, rarities, expansions, traits, owned, sort, account, showMissing]);

  if (!collection) notFound();

  const size = collectionSize(collection);
  const completion = ownedItems.length / size;
  const missing = Math.max(0, size - ownedItems.length);
  // The gaps themselves, not just how many. A set of a million has no gaps
  // worth listing — nobody is finishing Pixel Foxes, and walking it is the one
  // thing this app must never do.
  // Only where the gaps are fillable. A set of 1/1s has exactly one of each
  // card in the world and most of them are not for sale, so offering to close
  // it is offering something the market cannot deliver; a printed set has 218
  // of each and three listed right now.
  const gaps = size <= 400 && isPrinted(collection) ? collection.items.filter((i) => !account.ownedIds.has(i.id)) : [];
  // The rarest thing you hold here, which is the one you would show somebody.
  const best = [...ownedItems].sort((a, b) => a.rank - b.rank)[0];
  const value = valueOf(ownedItems);
  const watching = account.watchedSlugs.has(slug) || followed.includes(slug);

  const setRarityOptions = [...new Set(collection.items.map((i) => i.rarityLabel).filter(Boolean) as string[])];

  const pills: PillSpec[] = [
    ...(collection.expansions?.length
      ? [
          {
            id: 'expansion',
            label: 'Expansion',
            icon: Layers,
            description: 'Each release was minted on its own. Pick one, or several.',
            options: collection.expansions.map((e) => ({
              value: e.slug,
              label: e.name,
              hint: `${e.code} · ${e.count} cards`,
              art: (
                <span className="relative size-9 shrink-0 overflow-hidden rounded-lg">
                  <Image src={e.art.thumb} alt="" fill sizes="36px" className="object-cover" />
                </span>
              ),
            })),
            selected: expansions,
            onChange: setExpansions,
          } satisfies PillSpec,
        ]
      : []),
    ...(setRarityOptions.length > 1
      ? [
          {
            id: 'rarity',
            label: 'Rarity',
            icon: Sparkles,
            options: setRarityOptions.map((r) => ({
              value: r,
              label: r,
              hint: `${collection.items.filter((i) => i.rarityLabel === r).length} of ${formatCompact(size)}`,
              art: <RarityDot label={r} />,
            })),
            selected: rarities,
            onChange: setRarities,
          } satisfies PillSpec,
        ]
      : []),
    ...topTraitNames(slug, 3).map(
      (name): PillSpec => ({
        id: `trait-${name}`,
        label: name,
        icon: Layers,
        description: `How rare each ${name.toLowerCase()} is in this set.`,
        options: traitStats(slug)
          .filter((s) => s.name === name)
          .map((s) => {
            // Where the mark shows the number, the label says how rare it is
            // rather than printing the same digit beside itself.
            const shown = markCarriesValue(name, s.value);
            return {
              value: s.value,
              label: shown ? `${formatShare(s.share)} of the set` : s.value,
              hint: shown ? `${formatShare(s.share)} of the set` : `${formatShare(s.share)} of the set`,
              aria: `${name} ${s.value}, ${formatShare(s.share)} of the set`,
              art: <TraitMark name={name} value={s.value} />,
            };
          }),
        selected: traits[name] ?? [],
        onChange: (next) => setTraits((t) => ({ ...t, [name]: next })),
      }),
    ),
    {
      id: 'owned',
      label: 'Showing',
      icon: Eye,
      mode: 'single',
      options: showMissing
        ? [
            { value: 'all', label: 'Everything' },
            { value: 'owned', label: 'Only what I own' },
            { value: 'missing', label: "Only what I'm missing" },
          ]
        : [
            { value: 'all', label: 'Everything I hold' },
            { value: 'owned', label: 'Only what I own' },
          ],
      selected: owned,
      onChange: setOwned,
    },
    {
      id: 'sort',
      label: 'Sort',
      icon: SlidersHorizontal,
      mode: 'single',
      options: [
        { value: 'rarity', label: 'Rarest first' },
        { value: 'price-desc', label: 'Most valuable' },
        { value: 'price-asc', label: 'Least valuable' },
        { value: 'mint', label: 'Mint order' },
        { value: 'name', label: 'Name' },
      ],
      selected: sort,
      onChange: setSort,
    },
  ];

  return (
    <Tint stops={collection.palette.stops} intensity={0.9}>
      <div className="relative min-h-dvh bg-[var(--tint-bg)]">
        <TintWash height="78vh" />
        <Screen
          back={{ fallback: '/collection' }}
          title={collection.name}
          eyebrow={collection.category}
          onTitleClick={() => setAbout(true)}
          action={
            <>
              <Button
                variant="secondary"
                size="icon-xl"
                aria-label={watching ? 'Unfollow' : 'Follow'}
                onClick={() => collection && follow.toggle(collection)}
                className="bg-white/10 backdrop-blur-xl"
              >
                <Heart className={cn('size-[1.1rem]', watching && 'fill-current text-brand-ink')} />
              </Button>
              <Button
                variant="secondary"
                size="icon-xl"
                aria-label="More actions"
                onClick={() => setMenu(true)}
                className="bg-white/10 backdrop-blur-xl"
              >
                <MoreHorizontal className="size-[1.15rem]" />
              </Button>
            </>
          }
          sticky={
            <div className="flex flex-col gap-2.5 bg-transparent">
              <div className="px-4">
                <SearchField
                  value={query}
                  onChange={setQuery}
                  placeholder={`Search ${formatCompact(size)} collectibles`}
                  className="[&_input]:bg-[var(--tint-surface)]"
                />
              </div>
              <FilterPills
                pills={pills}
                onClear={() => {
                  setRarities([]);
                  setTraits({});
                }}
                trailing={
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--tint-surface)] p-1">
                    <ViewButton active={!binder} onClick={() => setBinder(false)} label="Grid">
                      <LayoutGrid className="size-4" />
                    </ViewButton>
                    <ViewButton active={binder} onClick={() => setBinder(true)} label="Binder">
                      <BookOpen className="size-4" />
                    </ViewButton>
                    {!binder &&
                      ([2, 4] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`${n} columns`}
                          onClick={() => setDensity(n)}
                          className={cn(
                            'flex size-7 items-center justify-center rounded-full text-[0.7rem] font-bold tabular-nums transition-colors',
                            density === n ? 'bg-brand text-primary-foreground' : 'text-[var(--tint-muted-foreground)]',
                          )}
                        >
                          {n}
                        </button>
                      ))}
                  </span>
                }
              />
            </div>
          }
        >
          <div className="flex flex-col gap-5 px-4 pt-2">
            <header className="flex items-start gap-4">
              {/* The cover whole. A set whose mark is a trading card was
                  being cropped square at the top of its own screen, and the
                  shadow goes with the crop: a drop shadow around a contained
                  picture outlines the empty space beside it. */}
              <Thumb
                src={collection.cover.thumb}
                width={collection.cover.width}
                height={collection.cover.height}
                sizes="96px"
                radius="rounded-[1.2rem]"
                className={cn('size-24', squareArt(collection.cover) && 'shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]')}
              />
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center gap-3">
                  <ProgressRing value={completion} size={46} stroke={4} color="var(--tint-accent)">
                    <span className="text-[0.62rem] font-bold tabular-nums">{Math.round(completion * 100)}%</span>
                  </ProgressRing>
                  <div className="min-w-0">
                    <p className="text-[1.05rem] leading-none font-bold tabular-nums">
                      {ownedItems.length}{' '}
                      <span className="text-[var(--tint-muted-foreground)]">of {formatCompact(size)}</span>
                    </p>
                    <p className="mt-1 text-[0.72rem] text-[var(--tint-muted-foreground)]">
                      {formatUsd(value.usd)} held
                    </p>
                  </div>
                </div>

                {/* The cover is ninety-six pixels tall and the ring and its
                    counts are fifty, which left a band of nothing beside the
                    artwork on every set in the app. Two chips, and both of
                    them go somewhere: the best thing you have in here, and the
                    cheapest way to have one more. */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {best ? (
                    <Link
                      href={`/collectible/${encodeURIComponent(best.id)}`}
                      className="flex min-w-0 items-center gap-1.5 rounded-full bg-[var(--tint-surface)] py-1 pr-2.5 pl-1 text-[0.7rem] font-semibold transition-colors hover:bg-[var(--tint-raised)]"
                    >
                      <span className="relative size-5 shrink-0 overflow-hidden rounded-full">
                        <Image src={best.thumb} alt="" fill sizes="20px" className="object-cover" />
                      </span>
                      <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                        Best · {ordinal(best.rank)}
                      </span>
                    </Link>
                  ) : null}
                  {missing > 0 ? (
                    // The gaps are a basket, not a search. Tapping the count
                    // opens the one screen that can close them.
                    gaps.length ? (
                      <button
                        type="button"
                        onClick={() => setFilling(true)}
                        className="flex min-w-0 items-center gap-1.5 rounded-full bg-[var(--tint-surface)] px-2.5 py-1.5 text-[0.7rem] font-semibold transition-colors hover:bg-[var(--tint-raised)]"
                      >
                        <ShoppingBag className="size-3 shrink-0 text-[var(--tint-muted-foreground)]" />
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap tabular-nums">
                          {formatCompact(missing)} missing · from {formatBsv(stats.floor)} BSV
                        </span>
                      </button>
                    ) : (
                      <Link
                        href={`/market/buy?collection=${slug}`}
                        className="flex min-w-0 items-center gap-1.5 rounded-full bg-[var(--tint-surface)] px-2.5 py-1.5 text-[0.7rem] font-semibold transition-colors hover:bg-[var(--tint-raised)]"
                      >
                        <ShoppingBag className="size-3 shrink-0 text-[var(--tint-muted-foreground)]" />
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap tabular-nums">
                          {formatCompact(missing)} missing · from {formatBsv(stats.floor)} BSV
                        </span>
                      </Link>
                    )
                  ) : null}
                </div>
              </div>
            </header>

            {collection.expansions?.length ? (
              <ExpansionBanner collection={collection} chosen={expansions} onClear={() => setExpansions([])} />
            ) : null}

            {collection.description ? (
              <ReadMore
                className="text-[0.85rem] leading-relaxed text-pretty text-[var(--tint-muted-foreground)]"
                linkClassName="text-[var(--tint-foreground)]"
              >
                {collection.description}
              </ReadMore>
            ) : null}

            {/* The one line on this page anybody could check against the
                chain. Quiet, and at the end of what the set says about
                itself rather than in front of it — and only for the sets
                that have one: the local catalogue's "outpoint" is its own
                slug, and printing that as if it were on chain is the kind of
                detail a collector checks once and never trusts again. */}
            {/^[0-9a-f]{64}_\d+$/i.test(collection.outpoint) ? (
              <button
                type="button"
                onClick={() => {
                  void copyDemo(collection.outpoint, 'Outpoint copied');
                }}
                className="-mt-1 flex w-fit items-center gap-1.5 self-start rounded-full py-1 font-mono text-[0.68rem] text-[var(--tint-muted-foreground)] transition-colors hover:text-[var(--tint-foreground)]"
              >
                {shortOutpoint(collection.outpoint)}
                <Copy className="size-3" />
              </button>
            ) : null}

            <SetMarket collection={collection} owned={ownedItems} />

            <div className="flex flex-wrap gap-2">
              <Button variant="brand" size="xl" className="max-[370px]:px-2 flex-1" asChild>
                <Link href={`/market/buy?collection=${slug}`}>
                  <ShoppingBag className="size-4" />
                  Buy from {formatBsv(stats.floor)} BSV
                </Link>
              </Button>
              <Button variant="secondary" size="xl" className="max-[370px]:px-2 bg-[var(--tint-raised)]" asChild>
                <Link href={`/market/buy?collection=${slug}&tab=offers`} aria-label="Offers">
                  <Tag className="size-4" />
                  {stats.offers}
                </Link>
              </Button>
            </div>

            {/* Nothing to explain when the gaps are not being drawn. */}
            <CoachMark id="missing-items" tail="bottom" when={showMissing}>
              The faded ones are your gaps. Tap one to see what filling it costs.
            </CoachMark>

            {binder ? (
              <Binder
                items={visible}
                ownedIds={account.ownedIds}
                onOpen={(id) => router.push(`/collectible/${encodeURIComponent(id)}`)}
              />
            ) : (
              <RevealGrid items={visible} collection={collection} ownedIds={account.ownedIds} density={density} />
            )}

            {supply && shown < supply ? (
              <MoreFoxes onReach={() => setShown((n) => Math.min(n + PAGE, supply))} />
            ) : null}

            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--tint-muted-foreground)]">
                Nothing matches those filters.
              </p>
            ) : null}
          </div>
        </Screen>

        <OverflowSheet
          open={menu}
          onOpenChange={setMenu}
          title={collection.name}
          description={collection.category}
          actions={[
            {
              icon: Info,
              label: 'About this collection',
              hint: 'What it is, and where it comes from',
              onSelect: () => setAbout(true),
            },
            {
              icon: watching ? HeartOff : Heart,
              label: watching ? 'Stop following' : 'Follow this set',
              hint: watching ? 'No more notifications when the floor moves' : 'Hear about floor moves and new drops',
              onSelect: () => collection && follow.toggle(collection),
            },
            {
              icon: isHidden ? Eye : EyeOff,
              label: isHidden ? 'Unhide this collection' : 'Hide this collection',
              hint: isHidden
                ? 'Put it back in Explore, search and your shelf'
                : 'Keep it out of Explore, search and your shelf',
              onSelect: () => {
                toggleHidden(slug);
                toast.success(
                  isHidden ? `${collection.name} is back` : `${collection.name} hidden`,
                  isHidden
                    ? undefined
                    : {
                        description: 'Bring it back from Settings · Hidden collections.',
                        action: {
                          label: 'Undo',
                          onClick: () => toggleHidden(slug),
                        },
                      },
                );
              },
            },
            {
              icon: Link2,
              label: 'Copy local demo link',
              onSelect: () => {
                void copyDemo(demoLink('/collection/' + slug), 'Local demo link copied');
              },
            },
          ]}
        />

        <CollectionSheet collection={collection} open={about} onOpenChange={setAbout} />

        {gaps.length ? (
          <FillGapsSheet open={filling} onOpenChange={setFilling} collection={collection} missing={gaps} />
        ) : null}
      </div>
    </Tint>
  );
}

/** How much of an endless set to make at a time. */
const PAGE = 60;

/**
 * The bottom of a set that has no bottom.
 *
 * An observer rather than a button: a million foxes is a thing you fall
 * through, and asking permission every sixty of them is sixteen thousand
 * questions.
 */
function MoreFoxes({ onReach }: { onReach: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reach = useRef(onReach);

  useEffect(() => {
    reach.current = onReach;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && reach.current(),
      // Early enough that the next sixty are on screen before the last of the
      // current sixty leaves it.
      { rootMargin: '800px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex items-center justify-center py-8">
      <span className="size-5 animate-spin rounded-full border-2 border-[var(--tint-muted-foreground)]/30 border-t-[var(--tint-accent)]" />
    </div>
  );
}

function ViewButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-full transition-colors',
        active ? 'bg-brand text-primary-foreground' : 'text-[var(--tint-muted-foreground)]',
      )}
    >
      {children}
    </button>
  );
}
