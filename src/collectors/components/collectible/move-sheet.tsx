'use client';

import { toast } from 'sonner';
import { ArrowRight, Check } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

/**
 * Putting something in a different deck of your own.
 *
 * The Decks tab is built on the idea that you keep a showcase, a trading deck
 * and a watch list — and the only way to get anything into one of them was to
 * send it to your own handle, which is a payment flow with an amount, a fee
 * and a counterparty who is you. Nobody does that twice.
 *
 * So this is not the send screen with the recipients filtered. There is no
 * amount and nothing to confirm, because moving between two things you hold
 * the keys to is one tap and the only question is which deck.
 */
export function MoveSheet({
  item,
  open,
  onOpenChange,
}: {
  item: Collectible;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const account = useAccount();
  const decks = useLiveAccounts();
  const move = useApp((s) => s.move);

  const others = decks.filter((d) => d.id !== account.id);

  function go(toId: string, toName: string) {
    move(account.id, toId, [item.id]);
    onOpenChange(false);
    toast.success(`Moved to ${toName}`, {
      description: `${item.shortName} left ${account.name}.`,
    });
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Move to another deck"
      description="Same keys, different shelf"
    >
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
        <Thumb
          src={item.thumb}
          width={item.width}
          height={item.height}
          sizes="52px"
          radius="rounded-xl"
          className="size-[3.2rem] shrink-0 bg-background"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9rem] font-semibold">{item.shortName}</p>
          <p className="flex items-center gap-1.5 truncate text-[0.74rem] text-muted-foreground">
            {account.name}
            <ArrowRight className="size-3 shrink-0" />
            <span className="text-foreground">a deck below</span>
          </p>
        </div>
      </div>

      {others.length ? (
        <ul className="flex flex-col gap-1.5">
          {others.map((deck) => (
            <li key={deck.id}>
              <button
                type="button"
                onClick={() => go(deck.id, deck.name)}
                className="group flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 text-left transition-colors hover:bg-secondary"
              >
                <AccountAvatar account={deck} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.92rem] leading-tight font-semibold">{deck.name}</span>
                  <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
                    {deck.ownedIds.size} collectibles · {deck.handle}
                  </span>
                </span>
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors group-hover:bg-brand group-hover:text-primary-foreground">
                  <Check className="size-3.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 py-6 text-center text-[0.85rem] text-pretty text-muted-foreground">
          This is your only deck. Make another one and you can sort things between them.
        </p>
      )}

      <p className="px-1 pb-2 text-[0.72rem] text-pretty text-muted-foreground">
        Both decks are yours, so nothing is sold and nobody is paid. It is still two movements on the chain, and the
        feed says so.
      </p>
    </BottomSheet>
  );
}
