'use client';

import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { collectionSize } from '@/lib/data/collections';
import { marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact, formatPercent } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useVisibleCollections } from '@/lib/use-hidden';
import { cn } from '@/lib/utils';

/**
 * The sets you are watching but do not necessarily hold.
 *
 * Following is a promise that you will hear when the floor moves, and a
 * promise is worth nothing if there is nowhere to see who it covers. So: one
 * row per set, the floor and the day's move on each, and unfollowing in one
 * tap — the same shape as the hidden-sets screen, because they are the same
 * kind of list.
 *
 * Seeded watches and session follows are one list here. Which of the two a set
 * arrived by is an implementation detail of the prototype and no business of
 * anybody reading the screen.
 */
export default function FollowingPage() {
  const account = useAccount();
  const followed = useApp((s) => s.followed);
  const toggleFollow = useApp((s) => s.toggleFollow);
  // Through the one seam, so a followed set that has been hidden stays
  // hidden: a list that forgets to filter is a list that leaks.
  const watched = useVisibleCollections().filter((c) => account.watchedSlugs.has(c.slug) || followed.includes(c.slug));

  return (
    <Screen back="/market" title="Following" eyebrow="Catalog">
      <div className="flex flex-col gap-3 px-4 pt-2">
        {watched.length === 0 ? (
          <EmptyState
            title="Not following anything yet"
            body="Follow a set from its own screen and you will hear when its floor moves. They collect here."
            action={{ label: 'Browse collections', href: '/market' }}
          />
        ) : (
          <>
            <p className="text-[0.8rem] text-pretty text-muted-foreground">
              You hear when any of {watched.length === 1 ? 'this one' : 'these'} moves.
            </p>
            <ul className="flex flex-col gap-1.5">
              {watched.map((collection) => {
                const stats = marketStats(collection.slug);
                const held = collection.items.filter((i) => account.ownedIds.has(i.id)).length;
                return (
                  <li key={collection.slug} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5">
                    <Link href={`/collection/${collection.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
                        <Image src={collection.cardArt.thumb} alt="" fill sizes="44px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.92rem] font-semibold">{collection.name}</span>
                        <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
                          {held ? `${held} of ${formatCompact(collectionSize(collection))} held` : collection.category}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[0.86rem] leading-none font-bold tabular-nums">
                          {formatBsv(stats.floor)}
                        </span>
                        <span
                          className={cn(
                            'mt-1 block text-[0.68rem] font-semibold tabular-nums',
                            stats.change24h >= 0 ? 'text-positive' : 'text-destructive',
                          )}
                        >
                          {formatPercent(stats.change24h)}
                        </span>
                      </span>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-9 shrink-0 rounded-full px-3.5"
                      onClick={() => {
                        toggleFollow(collection.slug);
                        toast.success(`Unfollowed ${collection.name}`);
                      }}
                    >
                      Unfollow
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Screen>
  );
}
