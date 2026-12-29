'use client';

import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { collectionSize } from '@/lib/data/collections';
import { formatCompact } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useHiddenCollections } from '@/lib/use-hidden';

/**
 * The sets you have put away.
 *
 * Hiding is only safe if unhiding is obvious, so this screen exists for one
 * job and does it in one tap per row. Each one still links to its own page:
 * hidden means out of the lists, not out of reach, and seeing what you are
 * about to bring back is most of the decision.
 */
export default function HiddenCollectionsPage() {
  const hidden = useHiddenCollections();
  const toggleHidden = useApp((s) => s.toggleHidden);
  const showEverything = useApp((s) => s.showEverything);

  return (
    <Screen
      back="/settings"
      title="Hidden collections"
      eyebrow="Settings"
      action={
        hidden.length > 1 ? (
          <Button
            variant="secondary"
            size="sm"
            className="h-9 rounded-full px-3.5"
            onClick={() => {
              showEverything();
              toast.success('Everything is back');
            }}
          >
            Show all
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3 px-4 pt-2">
        {hidden.length === 0 ? (
          <EmptyState
            title="Nothing is hidden"
            body="Hide a set from its own screen and it drops out of Explore, search and your shelf. It will be waiting here."
            action={{ label: 'Browse collections', href: '/market' }}
          />
        ) : (
          <>
            <p className="text-[0.8rem] text-pretty text-muted-foreground">
              {hidden.length === 1 ? 'One set is' : `${hidden.length} sets are`} kept out of Explore, search and your
              shelf. Anything you hold in {hidden.length === 1 ? 'it' : 'them'} is still yours.
            </p>
            <ul className="flex flex-col gap-1.5">
              {hidden.map((collection) => (
                <li key={collection.slug} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5">
                  <Link href={`/collection/${collection.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={collection.cardArt.thumb}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover opacity-60 saturate-50"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block overflow-hidden text-[0.92rem] font-semibold text-ellipsis whitespace-nowrap">
                        {collection.name}
                      </span>
                      <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                        {collection.category} · {formatCompact(collectionSize(collection))} items
                      </span>
                    </span>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-9 shrink-0 rounded-full px-3.5"
                    onClick={() => {
                      toggleHidden(collection.slug);
                      toast.success(`${collection.name} is back`);
                    }}
                  >
                    Unhide
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Screen>
  );
}
