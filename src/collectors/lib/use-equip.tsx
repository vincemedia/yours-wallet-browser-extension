'use client';

import { toast } from 'sonner';
import { AvatarSwapped } from '@/components/avatar-toast';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

/**
 * Wearing one of your collectibles as your picture.
 *
 * The whole point of a collectible-first wallet is that the thing you hold is
 * the thing you show, so this is one tap from the card rather than a trip to a
 * settings screen with a file picker in it.
 *
 * Only what you hold. A profile picture is a claim about ownership, and a
 * wallet that helps you make a false one is worse than a wallet with no
 * pictures in it — so the action is simply not offered for anything the active
 * account does not have.
 */
export function useEquip() {
  const account = useAccount();
  const equip = useApp((s) => s.equip);

  const worn = account.avatarItem;

  return {
    /** The collectible the active account is currently wearing, if any. */
    worn,
    /** Whether this account could wear this — it has to hold it first. */
    canEquip: (item: Collectible) => account.ownedIds.has(item.id),
    isWorn: (id: string) => worn === id,
    toggle: (item: Collectible) => {
      if (!account.ownedIds.has(item.id)) return;
      const off = worn === item.id;
      // Null rather than the id it shipped with: taking a picture off is a
      // decision, and the marble is what "no picture" looks like.
      equip(account.id, off ? null : item.id);
      toast.custom(
        () => (
          <AvatarSwapped
            account={account}
            before={{ ...account, avatarItem: worn }}
            after={{ ...account, avatarItem: off ? undefined : item.id }}
            title={off ? 'Picture removed' : `${item.shortName} equipped`}
            line={off ? `${account.name} is back to its mark.` : `${account.name} is wearing it everywhere.`}
          />
        ),
        { duration: 4200 },
      );
    },
  };
}
