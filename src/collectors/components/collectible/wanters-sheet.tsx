'use client';

import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { personaFor } from '@/lib/data/personas';
import { askingPrice, usd } from '@/lib/data/market';
import { formatUsd } from '@/lib/format';
import { TradeProposed } from '@/components/market/trade-toast';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import type { Wanter } from '@/lib/data/wants';
import { cn } from '@/lib/utils';

/**
 * Who is after this, and what they would give for it.
 *
 * The number on the card — "four people want this" — is a fact, and facts are
 * not worth a screen. What makes it worth opening is the second half: one of
 * those four is holding something you have been missing, and the swap writes
 * itself from the two want lists. So every row carries the thing they would
 * trade, not just their name.
 *
 * Somebody who wants it but holds nothing you need is still listed, at the
 * bottom, because an offer of money is an offer — it is just not one this
 * sheet can draft.
 */
export function WantersSheet({
  open,
  onOpenChange,
  item,
  wanters,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The card they are all after — yours. */
  item: Collectible;
  wanters: Wanter[];
}) {
  const account = useAccount();
  const propose = useApp((s) => s.propose);

  function swap(wanter: Wanter, want: Collectible) {
    propose(account.id, {
      counterparty: wanter.name,
      counterpartyHandle: wanter.handle,
      yours: [item.id],
      theirs: [want.id],
      note: `Straight swap: you want ${item.shortName}, I am missing ${want.shortName}.`,
    });
    onOpenChange(false);
    toast.custom(
      () => (
        <TradeProposed
          mine={account}
          counterparty={wanter.name}
          counterpartyHandle={wanter.handle}
          offered={[item.id]}
          wanted={[want.id]}
        />
      ),
      { duration: 5000 },
    );
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`${wanters.length} after ${item.shortName}`}
      description="What each of them is holding that you are missing."
      className="h-[82dvh]"
    >
      <ul className="flex flex-col gap-2.5">
        {wanters.map((wanter) => {
          const who = personaFor(wanter.handle);
          // Dearest first, so the card the draft proposes is the first
          // thumbnail under it. Sorting only the pick and then showing an
          // unsorted row drafts a swap for a card that is not on screen.
          const offering = [...wanter.offering].sort((a, b) => askingPrice(b) - askingPrice(a));
          const best = offering[0];
          return (
            <li key={wanter.handle} className="flex flex-col gap-2.5 rounded-2xl bg-surface p-3">
              <div className="flex items-center gap-3">
                {who ? <AccountAvatar account={who} size={40} /> : <Avatar seed={wanter.handle} size={40} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.92rem] leading-tight font-semibold">{wanter.name}</p>
                  <p className="truncate text-[0.72rem] text-muted-foreground">
                    {wanter.offering.length
                      ? `Holds ${wanter.offering.length} you are missing`
                      : 'Nothing you are missing'}
                  </p>
                </div>
                <Link
                  href={`/u/${wanter.handle}`}
                  className="flex h-8 shrink-0 items-center gap-0.5 rounded-full bg-secondary px-3 text-[0.74rem] font-semibold transition-colors hover:bg-accent"
                >
                  Showcase
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>

              {best ? (
                <>
                  {/* The draft: your card for theirs, both named, so the
                      proposal is read rather than assembled. */}
                  <div className="flex items-center gap-2 rounded-xl bg-background/50 p-2">
                    <Thumb item={item} />
                    <ArrowLeftRight className="size-3.5 shrink-0 text-muted-foreground" />
                    <Thumb item={best} />
                    <span className="min-w-0 flex-1 text-[0.72rem] text-muted-foreground tabular-nums">
                      {formatUsd(usd(askingPrice(best)))} their side
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {offering.slice(0, 4).map((offer) => (
                      <button
                        key={offer.id}
                        type="button"
                        onClick={() => swap(wanter, offer)}
                        aria-label={`Swap ${item.shortName} for ${offer.shortName}`}
                        className={cn(
                          'relative size-11 shrink-0 overflow-hidden rounded-lg ring-2 transition-[box-shadow,transform]',
                          offer.id === best.id ? 'ring-[var(--brand-mint)]' : 'ring-transparent hover:scale-[1.05]',
                        )}
                      >
                        <Image src={offer.thumb} alt="" fill sizes="44px" className="object-cover" />
                      </button>
                    ))}
                    <Button
                      variant="brand"
                      size="sm"
                      className="h-11 flex-1 rounded-xl"
                      onClick={() => swap(wanter, best)}
                    >
                      Propose swap
                    </Button>
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}

function Thumb({ item }: { item: Collectible }) {
  return (
    <span className="relative size-8 shrink-0 overflow-hidden rounded-md">
      <Image src={item.thumb} alt="" fill sizes="32px" className="object-cover" />
    </span>
  );
}
