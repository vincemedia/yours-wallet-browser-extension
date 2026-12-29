'use client';

import Image from '@/image';
import BoringAvatar from 'boring-avatars';
import { rarityPaint } from '@/components/collectible/trait-mark';
import { getCollectible } from '@/lib/data/collections';
import type { Account } from '@/lib/types';
import { cn } from '@/lib/utils';

import { Avatar, PALETTE } from './marble';
export { Avatar } from './marble';

/**
 * A collection or collectible with no usable artwork. Same marble, squared off
 * and larger, so an empty slot in a grid still has a shape and a colour rather
 * than being a hole.
 */
export function ArtFallback({ seed, className, label }: { seed: string; className?: string; label?: string }) {
  return (
    <span aria-hidden={!label} className={cn('relative block overflow-hidden', className)}>
      <span className="absolute inset-0 scale-[1.6]">
        <BoringAvatar name={seed} size={400} variant="marble" colors={PALETTE} square />
      </span>
      {label ? (
        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-xs font-semibold text-white/90 backdrop-blur-[1px]">
          {label}
        </span>
      ) : null}
    </span>
  );
}

/**
 * An account's picture.
 *
 * A wallet that holds a profile picture should wear one. Three answers, in the
 * order of how deliberate they are: a picture the user supplied, then a
 * collectible they hold and have nominated, then the marble.
 *
 * Only the middle one is a claim anybody can check — you have to hold the card
 * to wear it — which is why it is the one the app offers first and the one
 * that says which card it is. An upload is a picture.
 *
 * Rendered with `next/image` at the size it is drawn, so the tab bar is not
 * downloading a 960px fox to show it at 22. An upload is already a small data
 * URL by the time it is stored, so there is nothing for the optimiser to do
 * and it is passed through.
 *
 * A worn card with a tier on it rings the picture in that tier's paint, here
 * rather than at any call site, so the ring is on every face the app draws —
 * yours in the tab bar, somebody else's in a facepile, a seller's beside a
 * listing. A tier nobody can see anywhere but one screen is decoration; a tier
 * you start recognising across the app is a thing worth wearing a card for.
 *
 * Same build as `RarityDot`: the paint underneath, a ring of page behind the
 * picture so a pale tier still reads, and the picture on top.
 */
export function AccountAvatar({
  account,
  size = 40,
  className,
  loading,
}: {
  account: Pick<Account, 'avatarSeed' | 'avatarItem'> & { avatarImage?: string };
  size?: number;
  className?: string;
  /** `eager` for a face that will be mounted mid-animation rather than drawn. */
  loading?: 'eager' | 'lazy';
}) {
  const item = account.avatarItem ? getCollectible(account.avatarItem) : undefined;
  const src = account.avatarImage ?? item?.thumb;
  if (!src) return <Avatar seed={account.avatarSeed} size={size} className={className} />;

  // Only a worn card carries a tier. An upload is a picture of anything.
  const paint = !account.avatarImage && item?.rarityLabel ? rarityPaint(item.rarityLabel) : null;

  // Two rings scaled off the picture rather than fixed, so the tier is as
  // legible at 22px in the tab bar as at 88 on the profile.
  const band = paint ? Math.max(2, Math.round(size * 0.065)) : 0;
  const gap = paint ? Math.max(1, Math.round(size * 0.042)) : 0;
  // What the picture is actually drawn at once the rings have taken their cut.
  // Telling `next/image` the outer size while CSS draws it smaller is a warning
  // on every avatar in the app, and a worse source than it needed to fetch.
  const inner = size - 2 * (band + gap);

  // Every box here is an explicit number rather than a percentage. A chain of
  // `height: 100%` through a grid whose row is sized by its content is a
  // circular question, and the browser answers it with the picture's own
  // height — which came out 88 tall in a 76 tall ring.
  const picture = (
    <Image
      src={src}
      alt=""
      width={inner}
      height={inner}
      style={{ width: inner, height: inner }}
      loading={loading}
      unoptimized={Boolean(account.avatarImage)}
      className={cn(
        'rounded-full object-cover',
        // Pixel art, scaled down by a browser that would rather blur it.
        // A photograph is not pixel art and should be left alone.
        !account.avatarImage && '[image-rendering:pixelated]',
      )}
    />
  );

  if (!paint) {
    return (
      <span
        aria-hidden
        className={cn('inline-flex shrink-0 overflow-hidden rounded-full', className)}
        style={{ width: size, height: size }}
      >
        {picture}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn('inline-grid shrink-0 place-items-center rounded-full', className)}
      style={{ width: size, height: size, background: paint, padding: band }}
    >
      <span
        className="grid place-items-center rounded-full bg-background"
        style={{ width: size - 2 * band, height: size - 2 * band, padding: gap }}
      >
        {picture}
      </span>
    </span>
  );
}
