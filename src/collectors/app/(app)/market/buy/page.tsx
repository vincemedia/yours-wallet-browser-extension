'use client';

import { Suspense, useMemo, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { useSearchParams } from '@/navigation';
import { Layers, SlidersHorizontal, Tag } from 'lucide-react';
import { BuySheet } from '@/components/market/buy-sheet';
import { MakeOfferSheet } from '@/components/market/make-offer-sheet';
import { SellSheet } from '@/components/market/sell-sheet';
import { MyBook } from '@/components/market/my-book';
import { OfferList } from '@/components/market/offer-list';
import { VsMark } from '@/components/market/trade-rows';
import { FilterPills, type PillSpec } from '@/components/shell/filter-pills';
import { Button } from '@/components/ui/button';
import { YoursLoader } from '@/components/brand/animated-mark';
import { Thumb } from '@/components/collectible/thumb';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { askingPrice, collectionOffers, listingsFor, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatUsd, timeAgo } from '@/lib/format';
import type { Collectible } from '@/lib/types';
import { useAccount } from '@/lib/use-account';
import { useVisibleCollections } from '@/lib/use-hidden';
import { cn } from '@/lib/utils';

/**
 * The marketplace: what is for sale, and what people are bidding.
 *
 * Two sides of one book. Listings answer "what can I buy right now"; offers
 * answer "what can I sell right now" — and the second is the more useful of
 * the two for anyone who already owns something, which is why instant-sell sits
 * on every offer row rather than behind a flow.
 */
export default function MarketplacePage() {
  return (
    <Suspense fallback={<YoursLoader message="Opening the book" />}>
      <Marketplace />
    </Suspense>
  );
}

function Marketplace() {
  const params = useSearchParams();
  const account = useAccount();
  const shelf = useVisibleCollections();

  const [side, setSide] = useState<'listings' | 'offers'>(params.get('tab') === 'offers' ? 'offers' : 'listings');
  const [sets, setSets] = useState<string[]>(params.get('collection') ? [params.get('collection')!] : []);
  const [sort, setSort] = useState<string[]>(['price-asc']);
  const [buying, setBuying] = useState<{
    item: Collectible;
    price: number;
    seller?: string;
  } | null>(null);

  const active = sets.length ? sets : shelf.map((c) => c.slug);

  const listings = useMemo(() => {
    const all = active.flatMap((slug) => listingsFor(slug));
    const key = sort[0] ?? 'price-asc';
    return [...all].sort((a, b) => {
      if (key === 'price-desc') return b.price - a.price;
      if (key === 'recent') return b.listedAt.localeCompare(a.listedAt);
      return a.price - b.price;
    });
  }, [active, sort]);

  const offers = useMemo(
    () =>
      active
        .flatMap((slug) =>
          collectionOffers(slug).map((offer) => ({
            offer,
            floor: marketStats(slug).floor,
            collection: getCollection(slug)!,
            youOwn: getCollection(slug)!.items.filter((i) => account.ownedIds.has(i.id)).length,
          })),
        )
        // Deepest discount last: the offers worth taking are at the top.
        .sort((a, b) => b.offer.price / b.floor - a.offer.price / a.floor),
    [active, account],
  );

  const pills: PillSpec[] = [
    {
      id: 'collection',
      label: 'Collection',
      icon: Layers,
      options: shelf.map((c) => ({
        value: c.slug,
        label: c.name,
        hint: `${formatBsv(marketStats(c.slug).floor)} BSV floor`,
      })),
      selected: sets,
      onChange: setSets,
    },
    {
      id: 'sort',
      label: 'Sort',
      icon: SlidersHorizontal,
      mode: 'single',
      options: [
        { value: 'price-asc', label: 'Cheapest first' },
        { value: 'price-desc', label: 'Most expensive' },
        { value: 'recent', label: 'Recently listed' },
      ],
      selected: sort,
      onChange: setSort,
    },
  ];

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4">
        {(
          [
            ['listings', 'For sale', listings.length],
            ['offers', 'Offers', offers.length],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSide(id)}
            className={cn(
              'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[0.85rem] font-semibold transition-colors',
              side === id
                ? 'bg-brand text-primary-foreground'
                : 'bg-surface text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
            <span className="text-[0.7rem] font-bold opacity-60 tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      <FilterPills pills={pills} onClear={() => setSets([])} />

      <MyBook />

      {side === 'listings' ? (
        <ul className="flex flex-col gap-1.5 px-4">
          {listings.slice(0, 60).map((listing) => {
            const item = getCollectible(listing.collectibleId);
            if (!item) return null;
            const collection = getCollection(item.collection);
            const owned = account.ownedIds.has(item.id);
            return (
              <li key={listing.id} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5">
                {/* A tall card cropped to a square loses its top and bottom,
                    which on a trading card is the name and the stats. The box
                    is the same size either way; the artwork sits inside it. */}
                <Link
                  href={`/collectible/${encodeURIComponent(item.id)}`}
                  aria-label={item.name}
                  className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                >
                  <Image
                    src={item.thumb}
                    alt=""
                    width={item.width}
                    height={item.height}
                    sizes="56px"
                    className="max-h-full w-auto max-w-full rounded-lg object-contain"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.9rem] leading-tight font-semibold">{item.shortName}</p>
                  <p className="truncate text-[0.72rem] text-muted-foreground">
                    {collection?.name} · {listing.seller} · {timeAgo(listing.listedAt)}
                  </p>
                  <p className="text-[0.7rem] text-muted-foreground tabular-nums">
                    <VsMark price={listing.price} reference={askingPrice(item)} />
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[0.92rem] leading-none font-bold tabular-nums">{formatBsv(listing.price)}</p>
                  <p className="mt-0.5 text-[0.68rem] text-muted-foreground tabular-nums">
                    {formatUsd(usd(listing.price))}
                  </p>
                </div>
                <Button
                  variant={owned ? 'secondary' : 'brand'}
                  size="sm"
                  className="h-9 shrink-0 rounded-full px-3.5"
                  disabled={owned}
                  onClick={() => setBuying({ item, price: listing.price, seller: listing.seller })}
                >
                  {owned ? 'Owned' : 'Buy'}
                </Button>
              </li>
            );
          })}
          {listings.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing listed in those sets.</p>
          ) : null}
        </ul>
      ) : (
        <div className="flex flex-col gap-5 px-4">
          {offers.slice(0, 40).map(({ offer, floor, collection, youOwn }) => (
            <CollectionOfferBlock key={offer.id} offer={offer} floor={floor} collection={collection} youOwn={youOwn} />
          ))}
        </div>
      )}

      <BuySheet
        item={buying?.item ?? null}
        price={buying?.price ?? 0}
        seller={buying?.seller}
        open={buying != null}
        onOpenChange={(next) => !next && setBuying(null)}
      />
    </div>
  );
}

function CollectionOfferBlock({
  offer,
  floor,
  collection,
  youOwn,
}: {
  offer: ReturnType<typeof collectionOffers>[number];
  floor: number;
  collection: NonNullable<ReturnType<typeof getCollection>>;
  youOwn: number;
}) {
  const [offering, setOffering] = useState(false);
  const [selling, setSelling] = useState(false);

  return (
    <section className="rounded-[1.4rem] bg-surface p-3">
      <div className="mb-2.5 flex items-center gap-3">
        <Link href={`/collection/${collection.slug}`} aria-label={collection.name}>
          <Thumb
            src={collection.cardArt.thumb}
            width={collection.cardArt.width}
            height={collection.cardArt.height}
            sizes="40px"
            className="size-10"
            radius="rounded-xl"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.88rem] leading-tight font-semibold">{collection.name}</p>
          <p className="text-[0.7rem] text-muted-foreground tabular-nums">
            Floor {formatBsv(floor)} BSV
            {youOwn > 0 ? ` · you own ${youOwn}` : ''}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="h-9 shrink-0 rounded-full px-3.5"
          onClick={() => setOffering(true)}
        >
          <Tag className="size-3.5" />
          Offer
        </Button>
      </div>

      <OfferList offers={[offer]} reference={floor} canSell={youOwn > 0} onSell={() => setSelling(true)} />

      <MakeOfferSheet open={offering} onOpenChange={setOffering} collection={collection.slug} floor={floor} />
      <SellSheet offer={selling ? offer : null} open={selling} onOpenChange={setSelling} />
    </section>
  );
}
