'use client';
import { DemoExternal } from '@/components/demo-external';
import { copyDemo, demoLink } from '@/lib/demo-links';

import Image from '@/image';
import Link from '@/link';
import { useRouter } from '@/navigation';
import { toast } from 'sonner';
import {
  CalendarDays,
  ExternalLink,
  EyeOff,
  Heart,
  HeartOff,
  Layers,
  Link2,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { useFollow } from '@/lib/use-follow';
import { explorerTx } from '@/lib/explorer';
import { collectionSize } from '@/lib/data/collections';
import { marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import type { Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * What this set is, when the title is not enough.
 *
 * A collection's name is a truncated line in a header bar, its description is
 * three clamped lines under the artwork, and the project behind it is not
 * anywhere at all. One tap on the title opens all three: the set as its
 * publisher would present it — its own mark, its own colours, the whole blurb —
 * and the handful of places a collector actually wants to go from here.
 */
export function CollectionSheet({
  collection,
  open,
  onOpenChange,
}: {
  collection: Collection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const follow = useFollow();
  const toggleHidden = useApp((s) => s.toggleHidden);
  const togglePin = useApp((s) => s.togglePin);
  const pinned = useApp((s) => s.pinned);

  const stats = marketStats(collection.slug);
  const size = collectionSize(collection);
  const isFollowed = follow.isFollowed(collection.slug);
  const year = collection.released.slice(0, 4);

  function go(href: string) {
    onOpenChange(false);
    window.setTimeout(() => router.push(href), 180);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={collection.name}
      hideHeader
      className="overflow-hidden"
      flushTop
      bodyClassName="gap-4 px-0 pt-0"
    >
      <Tint stops={collection.palette.stops} intensity={0.9}>
        {/* The banner is the publisher's own two pieces of artwork: the set
            behind, the mark in front. Nothing else goes in here — and it runs
            to the sheet's own top edge, corners included, because a picture
            that stops short of the rounding is a picture in a box. */}
        <header className="relative h-48 overflow-hidden rounded-t-3xl">
          <Image
            src={collection.cardArt.image}
            alt=""
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="scale-[1.08] object-cover blur-[1px]"
          />
          <span
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-[var(--tint-bg)] via-[var(--tint-bg)]/55 via-55% to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-3.5 px-4 pb-3">
            <span className="relative size-[4.5rem] shrink-0 overflow-hidden rounded-[1.1rem] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] ring-1 ring-white/15">
              <Image src={collection.cover.thumb} alt="" fill sizes="72px" className="object-cover" />
            </span>
            <div className="min-w-0 flex-1 pb-0.5">
              <p className="text-[0.68rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
                {collection.category}
              </p>
              <h2 className="text-display text-[1.3rem] leading-tight text-balance">{collection.name}</h2>
            </div>
          </div>
        </header>

        <div className="flex flex-col gap-4 px-4 pt-3">
          <dl className="grid grid-cols-4 gap-2 rounded-[1.4rem] bg-[var(--tint-surface)] px-4 py-3">
            <Stat label="Items" value={formatCompact(size)} />
            <Stat label="Holders" value={formatCompact(stats.holders)} />
            <Stat label="Floor" value={formatBsv(stats.floor)} />
            <Stat label="Since" value={year} />
          </dl>

          {collection.description ? (
            <p className="text-[0.88rem] leading-relaxed text-pretty text-[var(--tint-muted-foreground)]">
              {collection.description}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            {collection.site ? (
              <Action
                icon={ExternalLink}
                label={collection.app ?? 'The project'}
                hint={collection.site.replace(/^https?:\/\//, '')}
                href={collection.site}
                external
              />
            ) : null}
            {collection.expansions?.length ? (
              <Action
                icon={Layers}
                label="Expansions"
                hint={`${collection.expansions.length} releases`}
                onSelect={() => go(`/collection/${collection.slug}/expansions`)}
              />
            ) : null}
            <Action
              icon={ShoppingBag}
              label="Buy one"
              hint={`from ${formatBsv(stats.floor)} BSV`}
              onSelect={() => go(`/market/buy?collection=${collection.slug}`)}
            />
            <Action
              icon={CalendarDays}
              label="On chain"
              hint="The collection inscription"
              href={explorerTx(collection.outpoint)}
              external
            />
            <Action
              icon={isFollowed ? HeartOff : Heart}
              label={isFollowed ? 'Following' : 'Follow'}
              hint={isFollowed ? 'You hear about this one' : 'Hear when the floor moves'}
              active={isFollowed}
              onSelect={() => follow.toggle(collection)}
            />
            <Action
              icon={Link2}
              label="Copy local demo link"
              hint="To this set"
              onSelect={() => {
                void copyDemo(demoLink('/collection/' + collection.slug), 'Local demo link copied');
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (pinned.includes(collection.slug)) togglePin(collection.slug);
              toggleHidden(collection.slug);
              onOpenChange(false);
              toast.success(`${collection.name} hidden`, {
                description: 'Bring it back from Settings · Hidden collections.',
                action: {
                  label: 'Undo',
                  onClick: () => toggleHidden(collection.slug),
                },
              });
            }}
            className="flex items-center justify-center gap-2 rounded-2xl py-2.5 text-[0.82rem] font-semibold text-[var(--tint-muted-foreground)] transition-colors hover:text-destructive"
          >
            <EyeOff className="size-4" />
            Hide this collection
          </button>
        </div>
      </Tint>
    </BottomSheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[0.62rem] tracking-wide text-[var(--tint-muted-foreground)] uppercase">{label}</dt>
      <dd className="truncate text-[0.92rem] font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * One place to go. A tile rather than a row: these are destinations, and six
 * of them in a column is a menu nobody reads to the bottom of.
 */
function Action({
  icon: Icon,
  label,
  hint,
  href,
  external = false,
  active = false,
  onSelect,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  href?: string;
  external?: boolean;
  active?: boolean;
  onSelect?: () => void;
}) {
  const inner = (
    <>
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-full',
          active ? 'bg-brand text-primary-foreground' : 'bg-[var(--tint-raised)] text-[var(--tint-foreground)]',
        )}
      >
        <Icon className="size-[1.05rem]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.85rem] font-semibold">{label}</span>
        {hint ? (
          <span className="block truncate text-[0.68rem] text-[var(--tint-muted-foreground)]">{hint}</span>
        ) : null}
      </span>
    </>
  );

  const shape =
    'flex min-h-[3.75rem] items-center gap-2.5 rounded-[1.4rem] bg-[var(--tint-surface)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--tint-raised)]';

  if (href) {
    return external ? (
      <DemoExternal href={href} className={shape}>
        {inner}
      </DemoExternal>
    ) : (
      <Link href={href} className={shape}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onSelect} className={shape}>
      {inner}
    </button>
  );
}
