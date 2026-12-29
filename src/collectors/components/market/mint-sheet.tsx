'use client';

import { useState } from 'react';
import { Minus, Plus, Sparkles } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { liveDrop } from '@/lib/data/launchpad';
import { usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { useAccount } from '@/lib/use-account';

/**
 * Buying a pack.
 *
 * One quantity control, one total, one button. The pause after confirming is
 * deliberate and short — a mint that resolves instantly feels like a form
 * submission, and this one is supposed to feel like paying for something you
 * are about to open.
 */
export function MintSheet({
  open,
  onOpenChange,
  onMinted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMinted: (packId: string) => void;
}) {
  const account = useAccount();
  const [quantity, setQuantity] = useState(1);
  const [minting, setMinting] = useState(false);

  const total = liveDrop.price * quantity;
  const bsv = account.assets.find((a) => a.id === 'bsv');
  const affordable = (bsv?.balance ?? 0) >= total;

  function confirm() {
    setMinting(true);
    window.setTimeout(() => {
      setMinting(false);
      setQuantity(1);
      onMinted(`pack-${Date.now().toString(36)}`);
    }, 1100);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !minting && onOpenChange(next)}
      title={minting ? 'Minting' : 'Mint a pack'}
      description={minting ? undefined : liveDrop.name}
    >
      {minting ? (
        <div className="flex flex-col items-center gap-4 py-10">
          <AnimatedMark className="h-16" cycle="1.8s" id="minting-grow" label="Minting" />
          <p className="text-sm text-muted-foreground">Writing it to the chain…</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-2xl bg-surface p-3.5">
            <span className="text-[0.92rem] font-semibold">Packs</span>
            <span className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="icon-xl"
                aria-label="One fewer"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="size-4" />
              </Button>
              <span className="w-8 text-center text-[1.3rem] font-bold tabular-nums">{quantity}</span>
              <Button
                variant="secondary"
                size="icon-xl"
                aria-label="One more"
                disabled={quantity >= 10}
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              >
                <Plus className="size-4" />
              </Button>
            </span>
          </div>

          <dl className="flex flex-col gap-1.5 rounded-2xl bg-surface p-3.5 text-[0.85rem]">
            <Row label="Cards" value={`${(liveDrop.pack?.cards ?? 10) * quantity}`} />
            <Row label="Price each" value={`${formatBsv(liveDrop.price)} BSV`} />
            <Row label="Network fee" value="Under a cent" />
            <div className="mt-1 flex items-baseline justify-between border-t border-border pt-2.5">
              <dt className="text-[0.92rem] font-semibold">Total</dt>
              <dd className="text-right">
                <span className="block text-[1.1rem] leading-none font-bold tabular-nums">{formatBsv(total)} BSV</span>
                <span className="text-[0.72rem] text-muted-foreground tabular-nums">{formatUsd(usd(total))}</span>
              </dd>
            </div>
          </dl>

          <Button variant="brand" size="xl" className="w-full" disabled={!affordable} onClick={confirm}>
            <Sparkles className="size-4" />
            {affordable ? 'Mint and open' : 'Not enough BSV'}
          </Button>
          <p className="text-center text-[0.72rem] text-muted-foreground">
            Paid from {account.name} · {formatBsv(bsv?.balance ?? 0)} BSV available
          </p>
        </>
      )}
    </BottomSheet>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
