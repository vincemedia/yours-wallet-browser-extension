'use client';
import { copyDemo, demoLink } from '@/lib/demo-links';

import { toast } from 'sonner';
import { bundledArt, downloadDemoFile } from '@/lib/demo-download';
import Image from '@/image';
import { useState } from 'react';
import { Copy, Download, Link2, Share2 } from 'lucide-react';

import { ProgressRing } from '@/components/progress-ring';
import { Tint } from '@/components/tint';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { collectionSize, getCollection } from '@/lib/data/collections';
import { askingPrice, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatCompact, formatUsd, ordinal } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

/**
 * The share card.
 *
 * A link preview of a collectible is a picture of a picture; what a collector
 * actually wants to post is the card *plus* the claim — the rank, the set, the
 * number. So the sheet composes one, tinted to the item, and the link is a
 * secondary action under it.
 */
export function ShareSheet({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: Collectible;
}) {
  const collection = getCollection(item.collection);
  const account = useAccount();
  const stats = marketStats(item.collection);
  const [copied, setCopied] = useState(false);

  const url = demoLink('/collectible/' + encodeURIComponent(item.id));
  async function copy(text: string, label: string) {
    if (await copyDemo(text, label + ' copied')) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  }

  async function share() {
    if (!navigator.share) {
      void copy(url, 'Link');
      return;
    }
    try {
      await navigator.share({
        title: item.name,
        text: `${item.shortName}, ${ordinal(item.rank)} rarest in ${collection?.name}`,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) void copy(url, 'Link');
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Share"
      description="Demo links open in this Chrome profile only."
    >
      <Tint stops={item.palette.stops} intensity={1}>
        <div className="relative overflow-hidden rounded-[1.5rem] p-4" style={{ background: 'var(--tint-bg)' }}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: 'var(--tint-hero)' }}
          />
          <div className="relative flex gap-3.5">
            <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl shadow-[0_16px_36px_-16px_rgba(0,0,0,0.9)]">
              <Image src={item.thumb} alt="" fill sizes="112px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
              <div className="min-w-0">
                <p className="truncate text-[0.68rem] text-[var(--tint-muted-foreground)]">{collection?.name}</p>
                <p className="line-clamp-2 text-[1.05rem] leading-tight font-bold text-balance text-[var(--tint-foreground)]">
                  {item.shortName}
                </p>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[0.66rem] text-[var(--tint-muted-foreground)]">
                    {ordinal(item.rank)} of {collection ? formatCompact(collectionSize(collection)) : '?'}
                  </p>
                  <p className="text-[0.95rem] leading-none font-bold text-[var(--tint-foreground)] tabular-nums">
                    {formatBsv(askingPrice(item))} BSV
                  </p>
                  <p className="text-[0.68rem] text-[var(--tint-muted-foreground)] tabular-nums">
                    {formatUsd(usd(askingPrice(item)))}
                  </p>
                </div>
                <ProgressRing
                  value={1 - (item.rank - 1) / Math.max(1, (collection ? collectionSize(collection) : 1) - 1)}
                  size={34}
                  stroke={3}
                  color="var(--tint-accent)"
                />
              </div>
            </div>
          </div>
          <p className="relative mt-3 text-[0.68rem] text-[var(--tint-muted-foreground)]">
            Demo · {account.name} · floor {formatBsv(stats.floor)} BSV
          </p>
        </div>
      </Tint>

      <div className="flex gap-2">
        <Button variant="brand" size="xl" className="flex-1" onClick={share}>
          <Share2 className="size-4" />
          Share
        </Button>
        <Button
          variant="secondary"
          size="icon-xl"
          className="size-13 rounded-2xl"
          aria-label="Copy link"
          onClick={() => copy(url, 'Link')}
        >
          {copied ? <Copy className="size-[1.1rem]" /> : <Link2 className="size-[1.1rem]" />}
        </Button>
        <Button
          variant="secondary"
          size="icon-xl"
          className="size-13 rounded-2xl"
          aria-label="Save image"
          onClick={async () => {
            try {
              const art = await bundledArt(item.image);
              downloadDemoFile(art, item.shortName, art.type.slice(6).replace(/[^a-z0-9]/g, ''));
            } catch {
              toast.error('Could not save this image');
            }
          }}
        >
          <Download className="size-[1.1rem]" />
        </Button>
      </div>
    </BottomSheet>
  );
}
