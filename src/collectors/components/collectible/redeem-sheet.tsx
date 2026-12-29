'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Box, Check, PackageCheck } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Claiming the thing the collectible stands for.
 *
 * Two questions and a warning, in that order. What size, where to send it,
 * and the fact that it happens once: the garment gets made and posted, and the
 * collectible reads redeemed from then on whoever holds it next. Everything
 * else this app does can be undone or re-listed; this cannot, so the sheet
 * says so in the place somebody is looking rather than in a footnote.
 *
 * The address is typed rather than picked. A wallet that remembered where you
 * live would be a wallet with your address in it, and this one has no reason
 * to keep it after the parcel is in the post.
 */
export function RedeemSheet({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: Collectible;
}) {
  const account = useAccount();
  const redeemIt = useApp((s) => s.redeem);

  const [size, setSize] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');

  const sizes = item.physical?.sizes ?? [];
  const ready = Boolean(size) && name.trim().length > 1 && address.trim().length > 8;

  function submit() {
    if (!ready || !size) return;
    redeemIt(account.id, {
      collectibleId: item.id,
      name: name.trim(),
      size,
      to: address.trim(),
    });
    onOpenChange(false);
    toast.success(`${item.shortName} redeemed`, {
      description: `A ${item.physical?.item.toLowerCase() ?? 'parcel'} in ${size} is on its way to ${name.trim()}.`,
    });
    window.setTimeout(() => {
      setSize(null);
      setName('');
      setAddress('');
    }, 220);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Redeem the ${item.physical?.item.toLowerCase() ?? 'item'}`}
      description="Once, and the collectible says so from then on"
    >
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
        <Thumb
          src={item.thumb}
          width={item.width}
          height={item.height}
          sizes="52px"
          radius="rounded-xl"
          className="size-[3.2rem] shrink-0 bg-background"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9rem] font-semibold">{item.shortName}</p>
          <p className="truncate text-[0.74rem] text-muted-foreground">
            {item.traits.find((t) => t.name === 'Color')?.value ?? item.rarityLabel}
          </p>
        </div>
        <Box className="size-5 shrink-0 text-muted-foreground" />
      </div>

      <section className="flex flex-col gap-2">
        <Label>Size</Label>
        <div className="grid grid-cols-5 gap-1.5">
          {sizes.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => setSize(option)}
              className={cn(
                'h-11 rounded-2xl text-[0.85rem] font-bold transition-colors',
                size === option
                  ? 'bg-brand text-primary-foreground'
                  : 'bg-surface text-muted-foreground hover:text-foreground',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <Label>Posted to</Label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          autoComplete="name"
          className="h-13 w-full rounded-2xl bg-surface px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <textarea
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          rows={3}
          placeholder="Street, town, postcode, country"
          autoComplete="street-address"
          className="w-full resize-none rounded-2xl bg-surface p-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </section>

      <p className="flex items-start gap-2.5 px-1 text-[0.76rem] leading-snug text-pretty text-muted-foreground">
        <PackageCheck className="mt-px size-3.5 shrink-0" />
        The address goes to whoever is posting it and is not kept here. The collectible stays yours, and stays sellable
        — what it will not do again is this.
      </p>

      <Button variant="brand" size="xl" className="mt-1 w-full" disabled={!ready} onClick={submit}>
        <Check className="size-4" />
        {size ? `Redeem in ${size}` : 'Pick a size'}
      </Button>
    </BottomSheet>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
      {children}
    </h3>
  );
}
