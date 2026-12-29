'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import Image from '@/image';
import Link from '@/link';
import {
  Bell,
  BookOpen,
  CheckCheck,
  FolderPlus,
  Layers,
  LayoutGrid,
  Rows3,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { Album } from '@/components/collection/album';
import { CollectibleRow } from '@/components/collectible/collectible-row';
import { CollectibleGrid, CollectibleTile } from '@/components/collectible/tile';
import { CollectionCard, CollectionRow } from '@/components/collection/collection-card';
import { CollectionMenu, Pressable } from '@/components/collection/collection-menu';
import { CollectionSearch } from '@/components/collection/collection-search';
import { MysteryRow } from '@/components/collection/mystery-row';
import { FolderCard } from '@/components/collection/folder-card';
import { FolderRow } from '@/components/collection/folder-row';
import { AddToFolderSheet } from '@/components/collectible/add-to-folder-sheet';
import { RarityDot } from '@/components/collectible/trait-mark';
import { BringOverSheet } from '@/components/collection/bring-over-sheet';
import { SelectionBar } from '@/components/collection/selection-bar';
import { CoachMark } from '@/components/coach-mark';
import { EmptyState } from '@/components/empty-state';
import { Stagger, StaggerItem } from '@/components/stagger';
import { NewFolderSheet } from '@/components/collection/new-folder-sheet';
import { PortfolioCard } from '@/components/collection/portfolio-card';
import { FilterPills, type PillSpec } from '@/components/shell/filter-pills';
import { Screen } from '@/components/shell/screen';
import { ScanButton } from '@/components/shell/scan-button';
import { SearchField } from '@/components/shell/search-field';
import { Button } from '@/components/ui/button';
import { collectionSize, rarityLabels } from '@/lib/data/collections';
import { askingPrice, isListed, marketStats } from '@/lib/data/market';
import { useUnread } from '@/lib/use-inbox';
import { formatBsv, formatCompact, formatPercent } from '@/lib/format';
import { useApp, useDeckFolders } from '@/lib/stores/app-store';
import {
  useAccount,
  useHoldings,
  useLiveAccounts,
  useOwnedItems,
  useWatchlist,
  type CollectionHolding,
} from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { useHidden } from '@/lib/use-hidden';
import { useSelection } from '@/lib/use-selection';
import { cn } from '@/lib/utils';

type Tab = 'sets' | 'folders' | 'all';

/**
 * The Collection tab.
 *
 * Three tabs over the same holdings, because a collection is three things at
 * once: the sets you are working through, the shelves you arranged yourself,
 * and, when you just want to look at everything, one long grid.
 *
 * And three ways to draw whichever of those you are on. Grid and list are the
 * usual pair. The album is not a denser or a sparser version of them: it is
 * the collection as an object, nine pockets to a sheet with covers on it, and
 * it ignores the tabs because an album is the whole deck bound in one order.
 */
export default function CollectionPage() {
  const account = useAccount();
  const holdings = useHoldings();
  const owned = useOwnedItems();
  const watching = useWatchlist();
  const folders = useDeckFolders();
  const density = useApp((s) => s.view.density);
  const setDensity = useApp((s) => s.setDensity);
  const view = useApp((s) => s.view.collection);
  const setView = useApp((s) => s.setCollectionView);
  const listItem = useApp((s) => s.listItem);
  const fileInFolder = useApp((s) => s.fileInFolder);

  const selection = useSelection();
  const [filing, setFiling] = useState(false);
  const [tab, setTab] = useState<Tab>('sets');
  const [query, setQuery] = useState('');
  const [rarities, setRarities] = useState<string[]>([]);
  const [sets, setSets] = useState<string[]>([]);
  const [sort, setSort] = useState<string[]>(['rarity']);
  const [newFolder, setNewFolder] = useState(false);
  /**
   * Whether the search surface is up.
   *
   * Focus opens it and the query keeps it open, which is the pair that makes
   * an empty field worth tapping: somewhere to go before you have typed
   * anything. Escape and the clear button put it away.
   */
  const [searching, setSearching] = useState(false);

  const unread = useUnread(account.id);
  const hidden = useHidden();
  const pinned = useApp((s) => s.pinned);
  const [pressed, setPressed] = useState<CollectionHolding | null>(null);
  const [bringing, setBringing] = useState(false);
  const decks = useLiveAccounts();

  // What an empty deck can actually do about it.
  const canSpend = (account.assets.find((a) => a.id === 'bsv')?.balance ?? 0) > 0;
  const elsewhere = decks.some((d) => d.id !== account.id && d.ownedIds.size > 0);

  const filteredHoldings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = holdings.filter(
      (h) => !hidden.has(h.collection.slug) && (!q || h.collection.name.toLowerCase().includes(q)),
    );
    // Pinned first, in the order they were pinned; everything else keeps the
    // shelf's own order underneath.
    const rank = (slug: string) => {
      const at = pinned.indexOf(slug);
      return at === -1 ? pinned.length : at;
    };
    return [...list].sort((a, b) => rank(a.collection.slug) - rank(b.collection.slug));
  }, [holdings, query, hidden, pinned]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Traits as well as names. The field has always said it searched them and
    // a collector looking for the one with the mustache is not looking for a
    // card called Mustache.
    const matches = (i: Collectible) =>
      i.name.toLowerCase().includes(q) || i.traits.some((t) => String(t.value).toLowerCase().includes(q));
    const list = owned.filter(
      (i) =>
        !hidden.has(i.collection) &&
        (!q || matches(i)) &&
        (sets.length === 0 || sets.includes(i.collection)) &&
        (rarities.length === 0 || (i.rarityLabel ? rarities.includes(i.rarityLabel) : false)),
    );
    const key = sort[0] ?? 'rarity';
    return [...list].sort((a, b) => {
      if (key === 'name') return a.name.localeCompare(b.name);
      if (key === 'price-asc') return askingPrice(a) - askingPrice(b);
      if (key === 'price-desc') return askingPrice(b) - askingPrice(a);
      if (key === 'recent') return (b.num ?? '').localeCompare(a.num ?? '');
      return a.rank - b.rank;
    });
  }, [owned, query, sets, rarities, sort, hidden]);

  // Shelves by name, so the one place folders are listed is a place they can
  // be found.
  const filteredFolders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? folders.filter((f) => f.name.toLowerCase().includes(q)) : folders;
  }, [folders, query]);

  const pills: PillSpec[] = [
    {
      id: 'set',
      label: 'Collection',
      icon: Layers,
      options: holdings
        .filter((h) => !hidden.has(h.collection.slug))
        .map((h) => ({
          value: h.collection.slug,
          label: h.collection.name,
          hint: `${h.owned.length} of ${formatCompact(collectionSize(h.collection))}`,
        })),
      selected: sets,
      onChange: (next) => {
        selection.clear();
        setSets(next);
      },
    },
    {
      id: 'rarity',
      label: 'Rarity',
      icon: Sparkles,
      options: rarityLabels.map((r) => ({ value: r, label: r, art: <RarityDot label={r} /> })),
      selected: rarities,
      onChange: (next) => {
        selection.clear();
        setRarities(next);
      },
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
        { value: 'recent', label: 'Most recent' },
        { value: 'name', label: 'Name' },
      ],
      selected: sort,
      onChange: setSort,
    },
  ];

  const empty = holdings.length === 0;
  const album = view === 'album';
  const finding = searching || query.trim().length > 0;

  return (
    <Screen
      large
      title="Collection"
      eyebrow={account.name}
      action={
        <>
          <ScanButton />
          <Button variant="secondary" size="icon-xl" className="relative" asChild>
            <Link href="/notifications" aria-label="Notifications">
              {/* On the button's outside corner rather than floating inside
                  it. Anchored to the icon it sat seven pixels in from the
                  edge, which reads as a sticker somebody put on the glyph; and
                  the outside corner is where anybody looks for an unread
                  count. */}
              <Bell className="size-[1.1rem]" />
              {unread > 0 ? (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-brand text-[0.58rem] font-bold text-primary-foreground tabular-nums ring-2 ring-background">
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button variant="secondary" size="icon-xl" aria-label="New folder" onClick={() => setNewFolder(true)}>
            <FolderPlus className="size-[1.1rem]" />
          </Button>
        </>
      }
      sticky={
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-4">
            <SearchField
              className="min-w-0 flex-1"
              value={query}
              onChange={setQuery}
              onFocus={() => {
                selection.stop();
                setSearching(true);
              }}
              onCancel={() => {
                setQuery('');
                setSearching(false);
              }}
              placeholder="Decks, sets, folders, cards, traits"
            />
            {finding ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearching(false);
                }}
                className="shrink-0 text-[0.85rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                Done
              </button>
            ) : null}
          </div>
          <div className={cn('no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4', finding && 'hidden')}>
            {/* The album is the whole deck bound in one order, so the tabs
                have nothing to say while it is open. The view toggle stays,
                because it is the way back out. */}
            {(album
              ? []
              : ([
                  ['sets', 'Sets', holdings.length],
                  ['folders', 'Folders', filteredFolders.length],
                  ['all', 'All', owned.length],
                ] as const)
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (tab !== id) selection.stop();
                  setTab(id);
                }}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.85rem] font-semibold transition-colors',
                  tab === id
                    ? 'bg-brand text-primary-foreground'
                    : 'bg-surface text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
                <span className="text-[0.7rem] font-bold opacity-60 tabular-nums">{count}</span>
              </button>
            ))}
            <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-surface p-1">
              <ViewToggle
                active={view === 'grid'}
                onClick={() => setView('grid')}
                label="Grid"
                icon={<LayoutGrid className="size-4" />}
              />
              <ViewToggle
                active={view === 'list'}
                onClick={() => setView('list')}
                label="List"
                icon={<Rows3 className="size-4" />}
              />
              {/* The third way. An open book rather than a stack of cards:
                  what this view does is turn pages. */}
              <ViewToggle
                active={view === 'album'}
                onClick={() => {
                  selection.stop();
                  setSets([]);
                  setRarities([]);
                  setView('album');
                }}
                label="Album"
                icon={<BookOpen className="size-4" />}
              />
            </span>
          </div>
          {tab === 'all' && !album && !finding ? (
            <FilterPills
              pills={pills}
              onClear={() => {
                selection.clear();
                setSets([]);
                setRarities([]);
              }}
              trailing={
                <>
                  <button
                    type="button"
                    onClick={() => (selection.active ? selection.stop() : selection.start())}
                    aria-pressed={selection.active}
                    className={cn(
                      'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8rem] font-semibold transition-colors',
                      selection.active
                        ? 'bg-brand text-primary-foreground'
                        : 'bg-surface text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <CheckCheck className="size-4" />
                    Select
                  </button>
                  {/* Columns are a grid question. In the list there is one. */}
                  <span
                    className={cn(
                      'flex shrink-0 items-center gap-1 rounded-full bg-surface p-1',
                      view === 'list' && 'hidden',
                    )}
                  >
                    {([2, 4] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`${n} columns`}
                        onClick={() => setDensity(n)}
                        className={cn(
                          'flex size-7 items-center justify-center rounded-full text-[0.7rem] font-bold tabular-nums transition-colors',
                          density === n ? 'bg-brand text-primary-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </span>
                </>
              }
            />
          ) : null}
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-4 pt-3">
        {finding ? (
          <CollectionSearch
            query={query}
            holdings={filteredHoldings}
            onClose={() => {
              setQuery('');
              setSearching(false);
            }}
          />
        ) : (
          <>
            {/* Above everything, including the empty state: a deck that holds
            nothing can still have a pack waiting, and that is the one thing
            worth saying to somebody with an empty shelf. */}
            <MysteryRow />

            {empty && (tab !== 'folders' || album) ? (
              /**
               * The first screen a new deck shows.
               *
               * It used to offer one way out — the catalog — which a deck holding
               * no BSV cannot buy anything from. So the way out depends on what
               * the deck actually has: money means go and spend it, another deck
               * with cards in it means bring one over, and neither means give
               * somebody the address.
               */
              <EmptyState
                title="Nothing here yet"
                body={
                  canSpend
                    ? `${account.name} holds nothing yet. Find something worth keeping.`
                    : elsewhere
                      ? `${account.name} holds nothing and has nothing to spend. Move something in from another of your decks, or have it sent here.`
                      : `${account.name} holds nothing and has nothing to spend. Give somebody the address and it lands here.`
                }
                action={
                  canSpend
                    ? { label: 'Explore collections', href: '/market' }
                    : elsewhere
                      ? { label: 'Bring something over', onClick: () => setBringing(true) }
                      : { label: 'Receive into this deck', href: '/receive' }
                }
              >
                {/* The other two, always. A first screen with one door is a first
                screen that is wrong for somebody. */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[0.78rem] font-semibold">
                  {canSpend || !elsewhere ? null : (
                    <Link href="/receive" className="text-brand-ink hover:underline">
                      Receive into this deck
                    </Link>
                  )}
                  {canSpend ? null : (
                    <Link href="/market" className="text-muted-foreground hover:underline">
                      Look around the catalog
                    </Link>
                  )}
                  {elsewhere && !canSpend ? null : elsewhere ? (
                    <button
                      type="button"
                      onClick={() => setBringing(true)}
                      className="text-muted-foreground hover:underline"
                    >
                      Bring something over
                    </button>
                  ) : null}
                </div>
              </EmptyState>
            ) : (
              <>
                {/* 122px lands on the Folders pill, which is the half of the sentence
                  nobody works out on their own. Nothing to point at in the
                  album, where the pills are not drawn. */}
                {album ? null : (
                  <CoachMark id="collection-views" tail="top" anchor={122} className="-mt-1">
                    Sets are what you are collecting.
                    <br />
                    Folders are shelves you made.
                  </CoachMark>
                )}

                {album ? <Album items={filteredItems} account={account} /> : null}

                {album ? null : <PortfolioCard />}

                {tab === 'sets' && !album ? (
                  view === 'list' ? (
                    <Stagger className="flex flex-col gap-2">
                      {filteredHoldings.map((h, i) => (
                        <StaggerItem key={h.collection.slug} index={i}>
                          <Pressable onPress={() => setPressed(h)}>
                            <CollectionRow collection={h.collection} owned={h.owned} />
                          </Pressable>
                        </StaggerItem>
                      ))}
                    </Stagger>
                  ) : (
                    <Stagger className="grid grid-cols-2 gap-3">
                      {filteredHoldings.map((h, i) => (
                        <StaggerItem key={h.collection.slug} index={i}>
                          <Pressable onPress={() => setPressed(h)} pinned={pinned.includes(h.collection.slug)}>
                            <CollectionCard collection={h.collection} owned={h.owned} priority={i < 2} />
                          </Pressable>
                        </StaggerItem>
                      ))}
                    </Stagger>
                  )
                ) : null}

                {tab === 'sets' && !album && watching.length ? (
                  <section className="flex flex-col gap-2.5">
                    <div className="flex items-baseline justify-between gap-2 px-0.5">
                      <h2 className="text-[1rem] font-bold">Watching</h2>
                      <p className="text-[0.72rem] text-muted-foreground">Followed, not owned</p>
                    </div>
                    <ul className="flex flex-col gap-1.5">
                      {watching.map((collection) => {
                        const stats = marketStats(collection.slug);
                        return (
                          <li key={collection.slug}>
                            <Link
                              href={`/collection/${collection.slug}`}
                              className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
                            >
                              <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
                                <Image
                                  src={collection.cardArt.thumb}
                                  alt=""
                                  fill
                                  sizes="44px"
                                  className="object-cover opacity-80"
                                />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-[0.9rem] font-semibold">
                                  {collection.name}
                                </span>
                                <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                                  Floor {formatBsv(stats.floor)} BSV · {stats.listed} listed
                                </span>
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 text-[0.78rem] font-semibold tabular-nums',
                                  stats.change24h >= 0 ? 'text-positive' : 'text-destructive',
                                )}
                              >
                                {formatPercent(stats.change24h)}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ) : null}

                {tab === 'folders' && !album ? (
                  filteredFolders.length === 0 ? (
                    <EmptyState
                      title="No folders yet"
                      body="Folders are your own shelves: a trade binder, a favourites row, a set you are hunting."
                      action={{ label: 'New folder', onClick: () => setNewFolder(true) }}
                    />
                  ) : view === 'list' ? (
                    <Stagger className="flex flex-col gap-2">
                      {filteredFolders.map((folder, i) => (
                        <StaggerItem key={folder.id} index={i}>
                          <FolderRow folder={folder} />
                        </StaggerItem>
                      ))}
                    </Stagger>
                  ) : (
                    <Stagger className="grid grid-cols-2 gap-3">
                      {filteredFolders.map((folder, i) => (
                        <StaggerItem key={folder.id} index={i}>
                          <FolderCard folder={folder} />
                        </StaggerItem>
                      ))}
                    </Stagger>
                  )
                ) : null}

                {tab === 'all' && !album ? (
                  !filteredItems.length ? (
                    <EmptyState
                      title="No matching collectibles"
                      body="Try another collection or rarity."
                      action={{
                        label: 'Clear filters',
                        onClick: () => {
                          selection.stop();
                          setSets([]);
                          setRarities([]);
                        },
                      }}
                    />
                  ) : view === 'list' ? (
                    <Stagger className="flex flex-col gap-1.5" whenVisible>
                      {filteredItems.map((item, i) => (
                        <StaggerItem key={item.id} index={i}>
                          <CollectibleRow
                            item={item}
                            selectable={selection.active}
                            selected={selection.has(item.id)}
                            onToggleSelected={() => selection.toggle(item.id)}
                          />
                        </StaggerItem>
                      ))}
                    </Stagger>
                  ) : (
                    <CollectibleGrid density={density} stagger={!selection.active}>
                      {filteredItems.map((item, i) => (
                        <CollectibleTile
                          key={item.id}
                          item={item}
                          owned
                          density={density}
                          priority={i < 6}
                          price={isListed(item) ? askingPrice(item) : undefined}
                          selectable={selection.active}
                          selected={selection.has(item.id)}
                          onToggleSelected={() => selection.toggle(item.id)}
                        />
                      ))}
                    </CollectibleGrid>
                  )
                ) : null}
              </>
            )}
          </>
        )}
      </div>

      <CollectionMenu holding={pressed} onClose={() => setPressed(null)} />
      <BringOverSheet open={bringing} onOpenChange={setBringing} />
      <AddToFolderSheet open={filing} onOpenChange={setFiling} collectibleIds={selection.ids} />
      <NewFolderSheet
        open={newFolder}
        onOpenChange={setNewFolder}
        onCreated={(id) => {
          if (selection.ids.length) fileInFolder(id, selection.ids, true);
          if (album) setView('grid');
          setTab('folders');
          setQuery('');
          setSearching(false);
          selection.stop();
        }}
      />

      <AnimatePresence>
        {selection.active ? (
          <SelectionBar
            count={selection.count}
            total={filteredItems.length}
            onSelectAll={() => selection.toggleAll(filteredItems.map((i) => i.id))}
            onDone={selection.stop}
            actions={[
              { icon: FolderPlus, label: 'Add to folder', onSelect: () => setFiling(true) },
              {
                icon: Tag,
                label: 'List for sale',
                onSelect: () => {
                  for (const id of selection.ids) {
                    const item = owned.find((o) => o.id === id);
                    if (item) listItem(id, askingPrice(item));
                  }
                  toast.success(`${selection.count} listed`, {
                    description: "At each one's estimate. Change any price from its own card.",
                  });
                  selection.stop();
                },
              },
              {
                icon: Layers,
                label: 'New folder',
                onSelect: () => setNewFolder(true),
              },
            ]}
          />
        ) : null}
      </AnimatePresence>
    </Screen>
  );
}

function ViewToggle({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-full transition-colors',
        active ? 'bg-brand text-primary-foreground' : 'text-muted-foreground',
      )}
    >
      {icon}
    </button>
  );
}
