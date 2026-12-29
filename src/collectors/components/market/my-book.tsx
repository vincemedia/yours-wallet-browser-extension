'use client';

import Image from '@/image';
import Link from '@/link';
import { X } from 'lucide-react';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatPercent, formatUsd, timeAgo } from '@/lib/format';
import { useApp, useDeckListings, useDeckOffers } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * Your side of the book: what you have listed and what you have bid on.
 *
 * Only appears once there is something in it. An empty "My offers" panel on
 * every visit is a permanent reminder that you have not done anything, which is
 * the opposite of what a marketplace should be telling you.
 */
export function MyBook() {
  const myOffers = useDeckOffers();
  const myListings = useDeckListings();
  const cancelOffer = useApp((s) => s.cancelOffer);
  const cancelListing = useApp((s) => s.cancelListing);

  if (!myOffers.length && !myListings.length) return null;

  return (
    <section className="mx-4 rounded-[1.4rem] bg-accent/60 p-3">
      <h2 className="mb-2 px-0.5 text-[0.82rem] font-bold">Yours in the book</h2>
      <ul className="flex flex-col gap-1.5">
        {myListings.map((listing) => {
          const item = getCollectible(listing.collectibleId);
          if (!item) return null;
          return (
            <Row
              key={listing.id}
              thumb={item.thumb}
              href={`/collectible/${encodeURIComponent(item.id)}`}
              title={item.shortName}
              subtitle={`Listed ${timeAgo(listing.at)} · ${getCollection(item.collection)?.name}`}
              price={listing.price}
              badge="Listed"
              onCancel={() => cancelListing(listing.id)}
            />
          );
        })}
        {myOffers.map((offer) => {
          const item = offer.collectibleId ? getCollectible(offer.collectibleId) : undefined;
          const collection = getCollection(offer.collection);
          const floor = marketStats(offer.collection).floor;
          return (
            <Row
              key={offer.id}
              thumb={item?.thumb ?? collection?.cardArt.thumb ?? ''}
              href={item ? `/collectible/${encodeURIComponent(item.id)}` : `/collection/${offer.collection}`}
              title={item ? item.shortName : `Any ${collection?.name}`}
              subtitle={`Offered ${timeAgo(offer.at)} · ${formatPercent(offer.price / floor - 1)} vs floor`}
              price={offer.price}
              badge="Offer"
              onCancel={() => cancelOffer(offer.id)}
            />
          );
        })}
      </ul>
    </section>
  );
}

function Row({
  thumb,
  href,
  title,
  subtitle,
  price,
  badge,
  onCancel,
}: {
  thumb: string;
  href: string;
  title: string;
  subtitle: string;
  price: number;
  badge: string;
  onCancel: () => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-background/40 p-2">
      <Link href={href} aria-label={title} className="relative size-11 shrink-0 overflow-hidden rounded-lg">
        {thumb ? <Image src={thumb} alt="" fill sizes="44px" className="object-cover" /> : null}
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.85rem] leading-tight font-semibold">{title}</p>
        <p className="truncate text-[0.68rem] text-muted-foreground tabular-nums">{subtitle}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[0.85rem] leading-none font-bold tabular-nums">{formatBsv(price)}</p>
        <p className="mt-0.5 text-[0.64rem] text-muted-foreground tabular-nums">{formatUsd(usd(price))}</p>
      </div>
      <span
        className={cn(
          'shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] font-bold tracking-wide uppercase',
          badge === 'Listed' ? 'bg-brand text-primary-foreground' : 'bg-secondary',
        )}
      >
        {badge}
      </span>
      <button
        type="button"
        aria-label={`Cancel ${badge.toLowerCase()}`}
        onClick={onCancel}
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </li>
  );
}
