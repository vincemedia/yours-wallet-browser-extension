import { Check } from 'lucide-react';

export function DeckAction({ active, name, onSwitch }: { active: boolean; name: string; onSwitch: () => void }) {
  return active ? (
    <span className="flex min-h-10 shrink-0 items-center gap-1 px-2 text-xs font-bold text-brand-ink">
      <Check size={15} aria-hidden /> Active
    </span>
  ) : (
    <button
      type="button"
      aria-label={'Switch to ' + name}
      onClick={onSwitch}
      className="min-h-10 shrink-0 rounded-full bg-brand px-4 text-sm font-bold transition-transform active:scale-95"
    >
      Switch
    </button>
  );
}
