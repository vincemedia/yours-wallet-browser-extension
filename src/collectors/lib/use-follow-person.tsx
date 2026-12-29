'use client';

import { toast } from 'sonner';
import { FollowedPersonToast } from '@/components/community/followed-person-toast';
import { personaFor } from '@/lib/data/personas';
import { useApp } from '@/lib/stores/app-store';

/**
 * Following a collector, and saying so properly.
 *
 * The same argument as `use-follow`, one layer out: three screens offer this —
 * the Community tab's suggestions, the people sheet, a showcase — and each of
 * them pressed the store and showed nothing. One hook means one answer, in one
 * voice, wherever it is pressed.
 */
export function useFollowPerson() {
  const following = useApp((s) => s.followedPeople);
  const toggleFollowPerson = useApp((s) => s.toggleFollowPerson);

  return {
    isFollowing: (handle: string) => following.includes(handle),
    toggle: (handle: string) => {
      const off = following.includes(handle);
      toggleFollowPerson(handle);

      if (off) {
        toast.success(`Unfollowed ${personaFor(handle)?.name ?? handle}`, {
          description: 'Their moves stop showing up in your feed.',
        });
        return;
      }

      toast.custom(() => <FollowedPersonToast handle={handle} />, {
        duration: 5200,
      });
    },
  };
}
