'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Gavel, Trash2 } from 'lucide-react';
import { Thumb } from '@/components/collectible/thumb';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Range } from '@/components/ui/range';
import { Switch } from '@/components/ui/switch';
import { askingPrice, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatUsd } from '@/lib/format';
import { exposure, subjectOf, watching, type Standing } from '@/lib/standing';
import { useAccount } from '@/lib/use-account';
import { useStanding } from '@/lib/use-standing';
import { cn } from '@/lib/utils';

/**
 * Putting a number on a want.
 *
 * Two questions and no form: how much, and should it bid. The ceiling opens
 * where the market already is — the floor for a set, the asking price for a
 * card — because the useful starting point is "about what it goes for" and
 * the useful gesture is nudging that up or down, not typing a figure into an
 * empty box.
 *
 * The exposure line is the one thing this screen owes somebody. A ceiling on
 * a set is a promise about every gap in it, and the worst case is the number
 * that matters before you switch a bid on — not the pleasant one.
 */
export function CeilingSheet({
  open,
  onOpenChange,
  kind,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: Standing['kind'];
  /** A collectible id, or a collection slug. */
  target: string;
}) {
  const account = useAccount();
  const { on, stand, unstand } = useStanding();
  const existing = on(kind, target);

  const subject = subjectOf({ id: '', kind, target, ceiling: 0, bid: false, at: '' });
  // Where the market is, which is where the slider should open.
  const market = kind === 'item' ? (subject.item ? askingPrice(subject.item) : 0.05) : marketStats(target).floor;
  const top = Math.max(0.02, Math.round(market * 3 * 100) / 100);

  const [ceiling, setCeiling] = useState(existing?.ceiling ?? round(market));
  const [bid, setBid] = useState(existing?.bid ?? false);

  const draft: Standing = {
    id: existing?.id ?? '',
    kind,
    target,
    ceiling,
    bid,
    at: existing?.at ?? '',
  };
  const gaps = watching(draft, account.ownedIds).length;
  const most = exposure(draft, account.ownedIds);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={kind === 'set' ? `Finish ${subject.name}` : subject.name}
      description={kind === 'set' ? 'One instruction for every gap in it' : 'Tell me when it lands under this'}
    >
      <div className="flex flex-col gap-5 px-4 pb-6">
        <div className="flex items-center gap-3.5 rounded-[1.4rem] bg-surface p-3.5">
          {subject.item ? (
            <Thumb
              src={subject.item.thumb}
              width={subject.item.width}
              height={subject.item.height}
              sizes="56px"
              radius="rounded-xl"
              className="size-14 bg-background"
            />
          ) : subject.collection ? (
            <Thumb
              src={subject.collection.cardArt.thumb}
              width={subject.collection.cardArt.width}
              height={subject.collection.cardArt.height}
              sizes="56px"
              radius="rounded-xl"
              className="size-14 bg-background"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.92rem] font-semibold">{subject.name}</p>
            <p className="text-[0.74rem] text-muted-foreground tabular-nums">
              {kind === 'set'
                ? `${gaps} ${gaps === 1 ? 'gap' : 'gaps'} · floor ${formatBsv(market)} BSV`
                : `Goes for about ${formatBsv(market)} BSV`}
            </p>
          </div>
        </div>

        <section className="flex flex-col gap-3 rounded-[1.4rem] bg-surface p-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Most you would pay{kind === 'set' ? ', each' : ''}
            </span>
            <span className="text-display text-[1.3rem] leading-none tabular-nums">
              {formatBsv(ceiling)}
              <span className="ml-1 text-[0.8rem] font-semibold text-muted-foreground">BSV</span>
            </span>
          </div>

          <Range
            label="Ceiling"
            min={0}
            max={top}
            step={top / 200}
            value={Math.min(ceiling, top)}
            onChange={(v) => setCeiling(round(v))}
          />

          <p className="text-[0.74rem] text-muted-foreground tabular-nums">
            {formatUsd(usd(ceiling))}
            {ceiling < market ? (
              <span className="ml-1.5 text-muted-foreground">· under what it goes for, so it may never fill</span>
            ) : null}
          </p>
        </section>

        <label className="flex items-center gap-3 rounded-[1.4rem] bg-surface p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
            <Gavel className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-semibold">Hold a bid there</span>
            <span className="block text-[0.72rem] text-pretty text-muted-foreground">
              {bid
                ? `Standing until you take it down. Up to ${formatBsv(most)} BSV if every one of them sells into it`
                : 'Otherwise it only watches, and tells you'}
            </span>
          </span>
          <Switch checked={bid} onCheckedChange={setBid} />
        </label>

        <div className="flex flex-col gap-2">
          <Button
            variant="brand"
            size="xl"
            className="w-full"
            disabled={ceiling <= 0}
            onClick={() => {
              stand({ kind, target, ceiling, bid });
              onOpenChange(false);
              toast.success(
                kind === 'set'
                  ? `Watching ${subject.name} under ${formatBsv(ceiling)} BSV`
                  : `Watching ${subject.name}`,
                {
                  description: bid
                    ? 'A bid is standing at that number.'
                    : 'You will hear the moment one lands under it.',
                },
              );
            }}
          >
            {existing ? 'Update it' : bid ? 'Stand the bid' : 'Watch for it'}
          </Button>
          {existing ? (
            <Button
              variant="ghost"
              size="xl"
              className={cn('w-full text-destructive')}
              onClick={() => {
                unstand(existing.id);
                onOpenChange(false);
                toast(`Stopped watching ${subject.name}`);
              }}
            >
              <Trash2 className="size-4" />
              Stop watching
            </Button>
          ) : null}
        </div>
      </div>
    </BottomSheet>
  );
}

/** Four places is what a BSV price is written to everywhere else here. */
const round = (n: number) => Math.round(n * 10_000) / 10_000;
