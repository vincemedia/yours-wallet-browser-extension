'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Days, hours, minutes, seconds to a drop.
 *
 * Rendered as four plates rather than a sentence, because the only reason a
 * countdown exists is to be read at a glance from across a room. Mounted-gated
 * so the server never renders a time that is already wrong by the time it
 * arrives.
 */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(to).getTime();
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [to]);

  const parts =
    left == null
      ? [null, null, null, null]
      : [
          Math.floor(left / 86_400_000),
          Math.floor(left / 3_600_000) % 24,
          Math.floor(left / 60_000) % 60,
          Math.floor(left / 1000) % 60,
        ];

  return (
    <div className={cn('grid grid-cols-4 gap-2', className)}>
      {parts.map((value, i) => (
        <div key={i} className="rounded-2xl bg-white/8 py-2.5 text-center backdrop-blur-xl">
          <p className="text-display text-[1.5rem] leading-none tabular-nums">
            {value == null ? '––' : String(value).padStart(2, '0')}
          </p>
          <p className="mt-1 text-[0.58rem] font-medium tracking-wide text-white/55 uppercase">
            {['Days', 'Hours', 'Mins', 'Secs'][i]}
          </p>
        </div>
      ))}
    </div>
  );
}
