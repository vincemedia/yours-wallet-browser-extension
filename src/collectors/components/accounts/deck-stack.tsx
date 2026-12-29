'use client';

import { DeckBox } from '@/components/accounts/deck-box';
import { DeckCard } from '@/components/accounts/deck-card';
import type { LiveAccount } from '@/lib/use-account';

/** The box is for inspection. Only a named row changes the active wallet.
 * Keep rows in place so a second tap can't switch to a different deck. */
export function DeckStack({
  decks,
  activeId,
  onSelect,
}: {
  decks: LiveAccount[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const active = decks.find((deck) => deck.id === activeId);
  return (
    <div className="flex flex-col gap-2">
      {active && <DeckBox key={active.id} account={active} />}
      {decks.map((deck) => (
        <DeckCard
          key={deck.id}
          compact
          account={deck}
          active={deck.id === activeId}
          onSelect={() => {
            if (deck.id !== activeId) onSelect(deck.id);
          }}
        />
      ))}
    </div>
  );
}
