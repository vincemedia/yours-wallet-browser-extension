'use client';

import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The only instruction on the screen.
 *
 * An intro you move through by scrolling has to say so, once, unmistakably,
 * and then get out of the way. It bobs rather than pulses: a thing that moves
 * down is telling you which way to go, where a thing that throbs is only
 * telling you it is still there.
 */
export function ScrollCue({ visible }: { visible: boolean }) {
  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5rem))] z-30 flex flex-col items-center gap-1.5',
        'transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <span className="text-[0.68rem] font-bold tracking-[0.3em] text-white/55 uppercase">Scroll</span>
      <ChevronDown className="size-5 animate-[cue-bob_1.8s_var(--ease-in-out-soft)_infinite] text-white/70" />
    </div>
  );
}
