'use client';

import { useState } from 'react';
import { BsvMark } from '@/components/brand/bsv-mark';
import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { Bell, Plus, Sparkles } from 'lucide-react';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { Countdown } from '@/components/market/countdown';
import { MintSheet } from '@/components/market/mint-sheet';
import { PackOpening } from '@/components/market/pack-opening';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { getCollection } from '@/lib/data/collections';
import { liveDrop, pastDrops, teaser } from '@/lib/data/launchpad';
import { usd } from '@/lib/data/market';
import { formatBsv, formatDate, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * The Launchpad.
 *
 * One drop you can actually finish, one you cannot see yet, and a wall of ones
 * you missed. The order is deliberate: scarcity is the product here, and a live
 * mint reads as scarce only when it is sitting above eighteen sold-out ones.
 */
export default function LaunchpadPage() {
  const [minting, setMinting] = useState(false);
  const [packId, setPackId] = useState<string | null>(null);
  const openedPacks = useApp((s) => s.openedPacks);

  const collection = getCollection(liveDrop.collection ?? '');
  const remaining = liveDrop.supply - liveDrop.minted;
  const progress = liveDrop.minted / liveDrop.supply;

  function onMinted(id: string) {
    setPackId(id);
    setMinting(false);
  }

  return (
    <div className="flex flex-col gap-7 pt-2">
      {/* the live drop */}
      <Tint stops={collection?.palette.stops} intensity={0.95} className="px-4">
        <section className="relative overflow-hidden rounded-[1.6rem] bg-[var(--tint-raised)]">
          <div className="relative aspect-[5/4] w-full overflow-hidden">
            <Image
              src={collection?.cardArt.image ?? ''}
              alt=""
              fill
              priority
              sizes="(max-width: 448px) 100vw, 416px"
              className="scale-110 object-cover opacity-50 blur-xl"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-[var(--tint-raised)] via-black/35 to-transparent"
            />
            <Image
              src="/images/gen5-pack.webp"
              alt="Elemental Warfare booster pack"
              fill
              sizes="260px"
              loading="eager"
              className="rotate-6 object-contain py-5 drop-shadow-[0_16px_16px_rgba(0,0,0,0.5)]"
            />
            <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[0.66rem] font-bold text-primary-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-current" />
              Minting now
            </span>
          </div>

          <div className="p-4 pt-0">
            <h2 className="text-display text-[1.45rem] leading-tight text-balance text-[var(--tint-foreground)]">
              {liveDrop.name}
            </h2>
            <p className="mt-1.5 text-[0.82rem] leading-snug text-pretty text-[var(--tint-muted-foreground)]">
              {liveDrop.blurb}
            </p>

            <div className="mt-4">
              <div className="flex items-baseline justify-between text-[0.75rem] tabular-nums">
                <span className="font-semibold text-[var(--tint-foreground)]">
                  {liveDrop.minted.toLocaleString()} of {liveDrop.supply.toLocaleString()} minted
                </span>
                <span className="text-[var(--tint-muted-foreground)]">{remaining} left</span>
              </div>
              <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--tint-surface)]">
                <span
                  className="block h-full rounded-full bg-brand"
                  style={{
                    width: `${progress * 100}%`,
                    transition: 'width var(--dur-slow) var(--ease-out-soft)',
                  }}
                />
              </span>
            </div>

            <div className="mt-4 flex items-end gap-3">
              <div>
                <p className="text-[0.64rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
                  Price
                </p>
                <p className="text-display text-[1.5rem] leading-none tabular-nums">
                  {formatBsv(liveDrop.price)}
                  <span className="ml-1 text-[0.82rem] font-semibold text-[var(--tint-muted-foreground)]">BSV</span>
                </p>
                <p className="text-[0.72rem] text-[var(--tint-muted-foreground)] tabular-nums">
                  {formatUsd(usd(liveDrop.price))}
                </p>
              </div>
              <Button variant="brand" size="xl" className="ml-auto flex-1" onClick={() => setMinting(true)}>
                <Sparkles className="size-4" />
                Mint a pack
              </Button>
            </div>

            {openedPacks.length > 0 ? (
              <p className="mt-3 text-center text-[0.72rem] text-[var(--tint-muted-foreground)]">
                You have opened {openedPacks.length} {openedPacks.length === 1 ? 'pack' : 'packs'} ·{' '}
                <Link href="/collection/champions" className="font-semibold underline">
                  see the cards
                </Link>
              </p>
            ) : null}
          </div>
        </section>
      </Tint>

      {/* the teaser */}
      <section className="px-4">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-surface-raised p-5 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-48"
            style={{
              background: 'radial-gradient(60% 100% at 50% 0%, rgba(52,211,153,0.3) 0%, rgba(1,1,1,0) 72%)',
            }}
          />
          <div className="relative">
            <AnimatedMark className="mx-auto h-14" cycle="5s" id="teaser-grow" label="" />
            <h2 className="text-display mt-4 text-[1.4rem]">{teaser.title}</h2>
            <p className="mx-auto mt-1.5 max-w-[22rem] text-[0.82rem] text-balance text-muted-foreground">
              {teaser.subtitle}
            </p>
            <Countdown to={teaser.at} className="mt-5" />
            <Button
              variant="secondary"
              size="xl"
              className="mt-4 w-full"
              onClick={() =>
                toast.success("We'll tell you", {
                  description: "You'll get a notification the moment it goes live.",
                })
              }
            >
              <Bell className="size-4" />
              Get launch alerts
            </Button>
          </div>
        </div>
      </section>

      {/* mint your own */}
      <section className="px-4">
        <Link
          href="/market/launchpad/create"
          className="flex items-center gap-3 rounded-[1.4rem] border border-dashed border-border p-4 transition-colors hover:bg-surface"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent">
            <Plus className="size-5 text-brand-ink" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.95rem] font-bold">Apply to launch your own</span>
            <span className="block text-[0.76rem] text-pretty text-muted-foreground">
              Name a set, set the supply and royalties, upload the art.
            </span>
          </span>
        </Link>
      </section>

      {/* past drops */}
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2 px-4">
          <h2 className="text-[1.05rem] font-bold">Recent mints</h2>
          <p className="text-[0.72rem] text-muted-foreground tabular-nums">{pastDrops.length} collections</p>
        </div>
        <div className="grid grid-cols-2 gap-3 px-4">
          {pastDrops.map((drop) => (
            <Link
              key={drop.id}
              href={`/collection/${drop.collection}`}
              className="group overflow-hidden rounded-[1.3rem] bg-surface"
            >
              <div className="relative aspect-square w-full overflow-hidden">
                <Image
                  src={drop.image ?? ''}
                  alt=""
                  fill
                  sizes="(max-width: 448px) 50vw, 200px"
                  className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-soft)] group-hover:scale-[1.05]"
                />
                <span
                  className={cn(
                    'absolute top-2 left-2 rounded-full px-2 py-0.5 text-[0.58rem] font-bold tracking-wide uppercase backdrop-blur-sm',
                    'bg-black/60 text-white/85',
                  )}
                >
                  Sold out
                </span>
              </div>
              <div className="p-3">
                <p className="truncate text-[0.85rem] leading-tight font-semibold">{drop.name}</p>
                <p className="flex items-center gap-1 text-[0.7rem] text-muted-foreground tabular-nums">
                  {formatDate(drop.at)} ·
                  <BsvMark className="size-3" />
                  <span className="font-semibold text-bsv">{formatBsv(drop.price)}</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <MintSheet open={minting} onOpenChange={setMinting} onMinted={onMinted} />
      {packId ? (
        <PackOpening key={packId} packId={packId} cards={liveDrop.pack?.cards ?? 10} onClose={() => setPackId(null)} />
      ) : null}
    </div>
  );
}
