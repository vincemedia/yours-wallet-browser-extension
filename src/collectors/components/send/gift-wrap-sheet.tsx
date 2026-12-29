'use client';

import { useEffect, useState } from 'react';
import { Gift, Inbox, Receipt } from 'lucide-react';
import { GiftWrap, type WrapPhase } from '@/components/send/gift-wrap';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import type { Collectible } from '@/lib/types';

/**
 * What the cent buys.
 *
 * Three sentences and a pack that wraps itself on a loop, because the thing
 * being explained is a thing to look at. Nothing here is a setting — the switch
 * is on the screen behind this sheet, and somebody who opened the (i) wanted to
 * know what it does, not to be asked again.
 */
export function GiftWrapSheet({
  item,
  open,
  onOpenChange,
}: {
  item: Collectible;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [phase, setPhase] = useState<WrapPhase>('open');

  // Wraps, turns, and starts over, for as long as anybody is watching.
  useEffect(() => {
    if (!open) return;
    const steps: [WrapPhase, number][] = [
      ['open', 0],
      ['closing', 500],
      ['turned', 1500],
      ['open', 3400],
    ];
    const timers = steps.map(([next, at]) => window.setTimeout(() => setPhase(next), at));
    const loop = window.setInterval(() => {
      steps.forEach(([next, at]) => window.setTimeout(() => setPhase(next), at));
    }, 4200);
    return () => {
      timers.forEach(window.clearTimeout);
      window.clearInterval(loop);
    };
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Gift wrap"
      description="A cent, and the thing arrives as a present."
    >
      <div className="flex flex-col gap-4">
        <div className="flex justify-center py-2">
          <GiftWrap item={item} phase={phase} className="h-44 w-32" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Note icon={Gift}>
            The collectible goes inside a wrapper inscribed alongside it. What lands in their deck is a sealed pack with
            your name on the back.
          </Note>
          <Note icon={Inbox}>
            They tear it open themselves. Until they do, nobody can see it in their collection. Not even you.
          </Note>
          <Note icon={Receipt}>
            One cent, for the second inscription. The collectible itself costs what it always costs to send.
          </Note>
        </div>

        <Button size="xl" className="w-full" onClick={() => onOpenChange(false)}>
          Got it
        </Button>
      </div>
    </BottomSheet>
  );
}

function Note({ icon: Icon, children }: { icon: typeof Gift; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-2xl bg-surface py-3 pr-3.5 pl-[1.15rem] text-[0.8rem] leading-snug text-pretty text-muted-foreground">
      <Icon className="mt-0.5 size-4 shrink-0 text-foreground" />
      <span>{children}</span>
    </p>
  );
}
