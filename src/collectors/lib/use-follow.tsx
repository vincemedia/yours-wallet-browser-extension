'use client';

import { toast } from 'sonner';
import { FollowedToast } from '@/components/collection/followed-toast';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collection } from '@/lib/types';

/**
 * Following a set, and saying so properly.
 *
 * Four screens offer this — the collection header, its menu, its sheet, the
 * overflow — and before this they each did their own `toggleFollow` and showed
 * nothing. Four silent buttons is four chances to wonder whether the tap
 * landed. One hook means one answer, in one voice, wherever it is pressed.
 */
export function useFollow() {
  const account = useAccount();
  const followed = useApp((s) => s.followed);
  const toggleFollow = useApp((s) => s.toggleFollow);

  const isFollowed = (slug: string) => account.watchedSlugs.has(slug) || followed.includes(slug);

  return {
    isFollowed,
    toggle: (collection: Collection) => {
      const off = isFollowed(collection.slug);
      toggleFollow(collection.slug);

      if (off) {
        toast.success(`Unfollowed ${collection.name}`, {
          description: 'You will not hear about this one any more.',
        });
        return;
      }

      // Counted after the fact, because the store has not told anybody yet and
      // the number on the button is the number the user is about to go and see.
      const watching = new Set([...account.watchedSlugs, ...followed, collection.slug]);
      toast.custom(() => <FollowedToast collection={collection} count={watching.size} />, { duration: 5200 });
    },
  };
}
