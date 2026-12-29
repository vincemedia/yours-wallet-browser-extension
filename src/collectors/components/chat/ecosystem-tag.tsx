'use client';

import Image from '@/image';
import { ecosystemFor } from '@/lib/chat';
import { cn } from '@/lib/utils';

/**
 * Which wallet somebody is in, beside their name.
 *
 * BRC-169 gives every identity a host and makes that host the sole authority
 * for its own names, so `@matty@yours` and `@matty@handcash` are two people.
 * The tag is how you tell at a glance, and it is worth telling: what you can
 * do with somebody — and how a card gets to them — depends on where they are.
 *
 * Nothing for the local one. A Yours collector talking to a Yours collector
 * does not need telling twice whose wallet they are both in.
 */
export function EcosystemTag({ handle, className, size = 14 }: { handle: string; className?: string; size?: number }) {
  const eco = ecosystemFor(handle);
  if (eco.local) return null;

  return (
    <span
      title={`${eco.name} · ${eco.domain}`}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[0.62rem] font-semibold text-muted-foreground',
        className,
      )}
    >
      {eco.icon ? (
        <Image src={eco.icon} alt="" width={size} height={size} className="size-[0.85em] shrink-0 object-contain" />
      ) : null}
      {eco.alias}
    </span>
  );
}
