import { YoursMark } from '@/components/brand/logo';
import { cn } from '@/lib/utils';

/**
 * The back of every card in this app.
 *
 * A deck has one back and you learn it by heart, so there is one of these and
 * everything that needs to show a card face-down uses it: the pack opening,
 * and the moment before a card's artwork has arrived.
 *
 * Which makes it the right placeholder too. A card whose picture has not
 * loaded is a card you are looking at the back of — not a pink rectangle,
 * which is what an empty frame under a holographic sweep turns into.
 */
export function CardBack({
  className,
  rounded = 'rounded-[1.4rem]',
  /** Breathe, for the version standing in for something still loading. */
  waiting = false,
  /** Unique per instance: the mark's gradient is defined by id. */
  id = 'card-back',
}: {
  className?: string;
  rounded?: string;
  waiting?: boolean;
  id?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'block overflow-hidden bg-gradient-to-br from-[#0e2019] via-[#071310] to-[#040b09] ring-1 ring-white/10',
        rounded,
        className,
      )}
    >
      <span
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'repeating-linear-gradient(135deg, #A1FF8B 0 1px, transparent 1px 11px)',
        }}
      />
      <span
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(60% 45% at 50% 48%, rgba(52,211,153,0.3) 0%, rgba(0,0,0,0) 70%)',
        }}
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <YoursMark
          className={cn(
            'h-[28%] opacity-90',
            waiting && 'animate-[card-back-pulse_1.6s_var(--ease-in-out-soft)_infinite]',
          )}
          id={id}
        />
      </span>
      <span className="absolute inset-x-0 bottom-4 text-center text-[0.6rem] font-bold tracking-[0.3em] text-white/25 uppercase">
        Yours
      </span>
    </span>
  );
}
