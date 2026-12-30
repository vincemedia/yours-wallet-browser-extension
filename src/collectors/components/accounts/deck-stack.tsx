'use client';

import { useState } from 'react';
import { DeckAction } from '../../../components/DeckAction';
import { DeckBox } from '@/components/accounts/deck-box';
import { DeckCard } from '@/components/accounts/deck-card';
import type { LiveAccount } from '@/lib/use-account';

/** The box is for inspection. Only the Switch action changes the active wallet.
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
  const [picked, pick] = useState<string>();
  const active = decks.find((d) => d.id === activeId);
  const viewed = decks.find((d) => d.id === picked) ?? active;
  const preview = viewed?.id !== activeId;
  return (
    <div className="flex flex-col gap-2">
      {viewed && <DeckBox key={viewed.id} account={viewed} endPreview={preview ? () => pick(undefined) : undefined} />}
      <p className="text-center text-xs text-muted-foreground" aria-live="polite">
        {preview
          ? 'Previewing ' + viewed?.name + ' · ' + active?.name + ' stays active'
          : 'Tap a deck to preview it. Choose Switch to use it.'}
      </p>
      {decks.map((deck) => (
        <div
          key={deck.id}
          className={
            'flex items-center gap-2 rounded-[1.25rem] p-3 ' + (deck.id === viewed?.id ? 'bg-secondary' : 'bg-surface')
          }
        >
          <DeckCard compact account={deck} active={deck.id === viewed?.id} onSelect={() => pick(deck.id)} />
          <DeckAction
            active={deck.id === activeId}
            name={deck.name}
            onSwitch={() => {
              pick(undefined);
              onSelect(deck.id);
            }}
          />
        </div>
      ))}
    </div>
  );
}
