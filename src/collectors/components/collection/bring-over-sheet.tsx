'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Filling a deck that has nothing in it.
 *
 * The move sheet runs the other way: you are looking at a card and choosing
 * where to put it. A deck you have just made has no cards to look at, so the
 * only way in was to switch decks, find something, move it, and switch back —
 * four steps, two of which are navigation.
 *
 * Same store action, pointed inward. Pick the deck, pick the cards, done.
 */
export function BringOverSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const account = useAccount();
  const decks = useLiveAccounts();
  const move = useApp((s) => s.move);

  const [fromId, setFromId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  // Only decks with something in them: offering to take cards out of an empty
  // one is offering a dead end to get out of a dead end.
  const sources = decks.filter((d) => d.id !== account.id && d.ownedIds.size > 0);
  const from = sources.find((d) => d.id === fromId);
  const items = from ? ([...from.ownedIds].map(getCollectible).filter(Boolean) as Collectible[]) : [];

  function close() {
    onOpenChange(false);
    // Only after the sheet is out of sight, or the first step flashes up on
    // the way down.
    window.setTimeout(() => {
      setFromId(null);
      setPicked([]);
    }, 220);
  }

  function bring() {
    if (!from || !picked.length) return;
    move(from.id, account.id, picked);
    toast.success(`${picked.length} ${picked.length === 1 ? 'card' : 'cards'} in ${account.name}`, {
      description: `Moved over from ${from.name}.`,
    });
    close();
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title={from ? `From ${from.name}` : 'Bring something over'}
      description={
        from
          ? 'Tap what should move. Both decks are yours, so nothing is sold.'
          : 'Move collectibles in from another of your decks'
      }
      onBack={from ? () => setFromId(null) : undefined}
    >
      {!from ? (
        sources.length ? (
          <ul className="flex flex-col gap-1.5">
            {sources.map((deck) => (
              <li key={deck.id}>
                <button
                  type="button"
                  onClick={() => setFromId(deck.id)}
                  className="group flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 text-left transition-colors hover:bg-secondary"
                >
                  <AccountAvatar account={deck} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.92rem] leading-tight font-semibold">{deck.name}</span>
                    <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
                      {deck.ownedIds.size} collectibles
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-1 py-6 text-center text-[0.85rem] text-pretty text-muted-foreground">
            Your other decks are empty too. Receive something into this one, or go and find it in the catalog.
          </p>
        )
      ) : (
        <>
          <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto">
            {items.map((item) => {
              const on = picked.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((old) => (on ? old.filter((id) => id !== item.id) : [...old, item.id]))}
                  className="relative"
                >
                  <Thumb
                    src={item.thumb}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 448px) 30vw, 128px"
                    radius="rounded-xl"
                    className={cn('w-full bg-surface transition-[filter,opacity]', on ? 'opacity-100' : 'opacity-70')}
                  />
                  <span
                    className={cn(
                      'absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full ring-2 transition-colors',
                      on ? 'bg-brand text-primary-foreground ring-brand' : 'bg-black/45 text-transparent ring-white/40',
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>

          <Button variant="brand" size="xl" className="mt-1 w-full" disabled={!picked.length} onClick={bring}>
            {picked.length ? `Move ${picked.length} to ${account.name}` : 'Pick something to move'}
            <ArrowLeft className="size-4" />
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
