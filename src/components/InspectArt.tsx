import { ChevronLeft, ChevronRight, Copy, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { InspectionDialog } from '@/components/collectible/inspection-dialog';
import { TurnCard } from '@/components/collectible/turn-card';
import type { DeckArt } from '@/components/accounts/deck-viewer';

export function InspectArt<T extends DeckArt>({
  cards,
  initial,
  close,
  action,
}: {
  cards: T[];
  initial: string;
  close: () => void;
  action?: (item: T) => ReactNode;
}) {
  const [id, setId] = useState(initial);
  const [copied, setCopied] = useState('');
  const index = Math.max(
    0,
    cards.findIndex((card) => card.id === id),
  );
  const item = cards[index];
  if (!item) return null;
  const step = (delta: number) => setId(cards[(index + delta + cards.length) % cards.length].id);
  return (
    <InspectionDialog title={item.name} onClose={close} onStep={step} immersive={false}>
      <div className="mx-auto flex h-full max-w-lg flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate text-lg">{item.name}</h2>
          <button
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10"
            onClick={close}
            aria-label="Close inspection"
          >
            <X size={18} />
          </button>
        </div>
        <div className="relative min-h-0 flex-1">
          <TurnCard item={item} key={item.id} next={() => step(1)} />
        </div>
        <div className="flex items-center justify-between text-xs text-white/70">
          <button
            aria-label="Previous collectible"
            disabled={cards.length < 2}
            onClick={() => step(-1)}
            className="p-3 disabled:opacity-30"
          >
            <ChevronLeft />
          </button>
          <span>
            {index + 1} of {cards.length} · Tap to flip · Drag to turn
          </span>
          <button
            aria-label="Next collectible"
            disabled={cards.length < 2}
            onClick={() => step(1)}
            className="p-3 disabled:opacity-30"
          >
            <ChevronRight />
          </button>
        </div>
        <button
          onClick={() =>
            void navigator.clipboard.writeText(item.id).then(
              () => setCopied(item.id),
              () => setCopied('error'),
            )
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-white/5 p-3 text-xs"
        >
          <Copy size={14} />
          {copied === item.id
            ? 'Copied outpoint'
            : copied === 'error'
              ? 'Copy failed'
              : item.id.slice(0, 14) + '…' + item.id.slice(-10)}
        </button>
        {action?.(item)}
      </div>
    </InspectionDialog>
  );
}
