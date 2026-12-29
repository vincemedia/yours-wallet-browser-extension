'use client';

import Link from '@/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { formatCompact, formatUsd } from '@/lib/format';
import { usd } from '@/lib/data/market';
import { valueOfIds } from '@/lib/portfolio';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Changing decks without leaving what you were doing.
 *
 * The Decks tab is the full switcher and should stay that way — it is a
 * screen about the decks themselves. But half the places that mention which
 * deck you are in are places where being in the wrong one is the whole
 * problem: an address to receive into, a page about to be shared, a balance
 * about to be spent. Walking to another tab to fix that loses the thing you
 * were in the middle of.
 *
 * So the same list, in a sheet, from wherever the sentence said it. Each row
 * carries what the deck holds and what it is worth, because "which deck" is a
 * question nobody answers from the name alone.
 */
export function DeckSheet({
  open,
  onOpenChange,
  title = 'Switch decks',
  description = 'Everything on screen follows the one you pick',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
}) {
  const active = useAccount();
  const decks = useLiveAccounts();
  const setAccount = useApp((s) => s.setAccount);

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <ul className="flex flex-col gap-1.5">
        {decks.map((deck) => {
          const here = deck.id === active.id;
          return (
            <li key={deck.id}>
              <button
                type="button"
                onClick={() => {
                  if (!here) setAccount(deck.id);
                  onOpenChange(false);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors',
                  here ? 'bg-secondary' : 'bg-surface hover:bg-secondary',
                )}
              >
                <AccountAvatar account={deck} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.92rem] leading-tight font-semibold">{deck.name}</span>
                  <span className="block truncate text-[0.72rem] text-muted-foreground">
                    {formatCompact(deck.ownedIds.size)} {deck.ownedIds.size === 1 ? 'collectible' : 'collectibles'} ·{' '}
                    {formatUsd(usd(valueOfIds([...deck.ownedIds]).bsv), {
                      compact: true,
                    })}
                  </span>
                </span>
                {here ? (
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--brand-mint)]/15 px-2.5 py-1 text-[0.66rem] font-bold text-brand-ink">
                    <Check className="size-3" strokeWidth={3} />
                    In this one
                  </span>
                ) : (
                  <span className="shrink-0 text-[0.74rem] font-semibold text-muted-foreground">Switch</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* The full screen is still the full screen: making one, forgetting
          one, and the twelve words all live there. */}
      <Link
        href="/decks"
        onClick={() => onOpenChange(false)}
        className="mx-auto flex items-center gap-1 py-1 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        Manage decks
        <ArrowUpRight className="size-3.5" />
      </Link>
    </BottomSheet>
  );
}
