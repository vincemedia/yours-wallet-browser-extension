'use client';

import { useState } from 'react';
import { useRouter } from '@/navigation';
import { toast } from 'sonner';
import { EyeOff, Heart, HeartOff, Layers, Link2, Pin, PinOff, Printer, ShoppingBag } from 'lucide-react';
import { OverflowSheet } from '@/components/collectible/overflow-sheet';
import { PrintSheet } from '@/components/collectible/print-sheet';
import { useFollow } from '@/lib/use-follow';
import { collectionSize } from '@/lib/data/collections';
import { marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useLongPress } from '@/lib/use-long-press';
import { useAccount, type CollectionHolding } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Everything you can do to a set without opening it.
 *
 * Held rather than tapped, because the tap is already the most important thing
 * you can do with a set and nothing should take it. The gesture is the one
 * every phone teaches: hold a thing to find out what it can do.
 */

export function Pressable({
  onPress,
  pinned = false,
  children,
}: {
  onPress: () => void;
  /** Marks the tile while it is held at the top of the shelf. */
  pinned?: boolean;
  children: React.ReactNode;
}) {
  const [holding, setHolding] = useState(false);
  const press = useLongPress(() => {
    setHolding(false);
    onPress();
  });

  return (
    <div
      {...press}
      onPointerDown={(e) => {
        setHolding(true);
        press.onPointerDown(e);
      }}
      onPointerUp={() => {
        setHolding(false);
        press.onPointerUp();
      }}
      onPointerCancel={() => {
        setHolding(false);
        press.onPointerCancel();
      }}
      onPointerLeave={() => {
        setHolding(false);
        press.onPointerLeave();
      }}
      onPointerMove={press.onPointerMove}
      // The press has to be visible before the menu arrives or the hold feels
      // like nothing happening until suddenly something does.
      className={cn(
        'relative touch-manipulation transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] select-none [-webkit-touch-callout:none]',
        holding && 'scale-[0.975]',
      )}
    >
      {children}
      {pinned ? (
        <span
          aria-label="Pinned"
          className="pointer-events-none absolute top-2 right-2 z-10 flex size-6 items-center justify-center rounded-full bg-brand text-primary-foreground shadow-[0_6px_16px_-6px_var(--brand-emerald)]"
        >
          <Pin className="size-3" />
        </span>
      ) : null}
    </div>
  );
}

export function CollectionMenu({ holding, onClose }: { holding: CollectionHolding | null; onClose: () => void }) {
  const router = useRouter();
  const pinned = useApp((s) => s.pinned);
  const togglePin = useApp((s) => s.togglePin);
  const follow = useFollow();
  const toggleHidden = useApp((s) => s.toggleHidden);
  const account = useAccount();
  /**
   * What is on its way to the printer.
   *
   * Held here rather than taken from `holding`, because the menu closes as the
   * print sheet opens — and a sheet whose parent returns null the moment it is
   * asked for is a sheet nobody ever sees.
   */
  const [printing, setPrinting] = useState<CollectionHolding | null>(null);

  if (!holding) {
    return printing ? (
      <PrintSheet
        open
        onOpenChange={(next) => !next && setPrinting(null)}
        items={printing.owned}
        title={printing.collection.name}
        deck={account.name}
      />
    ) : null;
  }

  const { collection, owned } = holding;
  const isPinned = pinned.includes(collection.slug);
  const isFollowed = follow.isFollowed(collection.slug);
  const stats = marketStats(collection.slug);
  const missing = Math.max(0, collectionSize(collection) - owned.length);

  return (
    <OverflowSheet
      open
      onOpenChange={(next) => !next && onClose()}
      title={collection.name}
      description={`${owned.length} of ${formatCompact(collectionSize(collection))} · ${collection.category}`}
      actions={[
        {
          icon: isPinned ? PinOff : Pin,
          label: isPinned ? 'Unpin from the top' : 'Pin to the top',
          hint: isPinned ? 'Back to its place in the shelf' : 'Keep it first, whatever you hold of it',
          onSelect: () => togglePin(collection.slug),
        },
        ...(missing > 0
          ? [
              {
                icon: ShoppingBag,
                label: `Fill a gap · from ${formatBsv(stats.floor)} BSV`,
                hint: `${formatCompact(missing)} still missing`,
                onSelect: () => router.push(`/market/buy?collection=${collection.slug}`),
              },
            ]
          : []),
        ...(collection.expansions?.length
          ? [
              {
                icon: Layers,
                label: 'Browse the expansions',
                hint: `${collection.expansions.length} releases`,
                onSelect: () => router.push(`/collection/${collection.slug}/expansions`),
              },
            ]
          : []),
        {
          icon: isFollowed ? HeartOff : Heart,
          label: isFollowed ? 'Stop following' : 'Follow this set',
          hint: isFollowed ? undefined : 'Hear when the floor moves',
          onSelect: () => follow.toggle(collection),
        },
        ...(owned.length
          ? [
              {
                icon: Printer,
                label: 'Print a binder page',
                hint: `${owned.length} of these, nine to a page`,
                onSelect: () => {
                  setPrinting(holding);
                  onClose();
                },
              },
            ]
          : []),
        {
          icon: Link2,
          label: 'Copy a link to the set',
          onSelect: () => {
            void navigator.clipboard?.writeText(`${window.location.origin}/collection/${collection.slug}`);
            toast.success('Link copied');
          },
        },
        {
          icon: EyeOff,
          label: 'Hide this collection',
          hint: 'Out of Explore, search and your shelf',
          onSelect: () => {
            // A hidden set has no business holding the top of a shelf it is
            // not on.
            if (isPinned) togglePin(collection.slug);
            toggleHidden(collection.slug);
            toast.success(`${collection.name} hidden`, {
              description: 'Bring it back from Settings · Hidden collections.',
              action: { label: 'Undo', onClick: () => toggleHidden(collection.slug) },
            });
          },
        },
      ]}
    />
  );
}
