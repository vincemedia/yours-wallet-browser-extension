'use client';

import { Box, PackageCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { checkedLine, type Redemption } from '@/lib/redeem';
import type { Collectible } from '@/lib/types';

/**
 * Whether the thing behind the collectible has been claimed.
 *
 * Modelled on how the issuer states it: the status in a line you cannot miss,
 * a sentence saying what that means, the record underneath, and the date the
 * records were checked — because a claim is a fact about a database at a
 * moment, and a page that asserts it timelessly will be wrong one day without
 * noticing.
 *
 * The button is only here for the holder, and only while there is something to
 * claim. Everybody else gets the state, which is worth knowing before buying:
 * an unredeemed one is a hoodie and a picture, and a redeemed one is a picture
 * with a story.
 */
export function PhysicalPanel({
  item,
  claimed,
  owned,
  onRedeem,
}: {
  item: Collectible;
  claimed: Redemption | null;
  owned: boolean;
  onRedeem: () => void;
}) {
  if (!item.physical) return null;
  const thing = item.physical.item.toLowerCase();

  return (
    <section
      aria-label="Physical item redemption"
      data-redemption-status={claimed ? 'redeemed' : 'unredeemed'}
      className="rounded-2xl bg-[var(--tint-surface)] p-4"
    >
      <div className="flex items-start gap-2.5">
        {claimed ? (
          <PackageCheck className="mt-0.5 size-[1.15rem] shrink-0 text-[var(--tint-muted-foreground)]" />
        ) : (
          <Box className="mt-0.5 size-[1.15rem] shrink-0 text-brand-ink" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[0.92rem] leading-snug font-bold">
            {claimed ? `Physical ${thing} redeemed` : `Physical ${thing} unredeemed`}
          </p>
          <p className="mt-1 text-[0.82rem] leading-snug text-pretty text-[var(--tint-muted-foreground)]">
            {claimed
              ? `Claimed in size ${claimed.size} on ${formatDate(claimed.at)}${
                  claimed.mine ? ' by you' : ''
                }. The garment has been posted; the collectible keeps the record.`
              : `This one has not been claimed. Whoever holds it can have the ${thing} itself made and posted, once, in a size of their choosing.`}
          </p>

          {claimed ? (
            <p className="mt-2 text-[0.78rem] text-[var(--tint-muted-foreground)]">
              {claimed.mine ? `Posted to ${claimed.to}.` : 'Redeemed by a previous holder.'}
            </p>
          ) : null}

          {!claimed && owned ? (
            <Button variant="tint" size="lg" className="mt-3 w-full" onClick={onRedeem}>
              <Box className="size-4" />
              Redeem the {thing}
            </Button>
          ) : null}

          <p className="mt-2.5 text-[0.68rem] text-[var(--tint-muted-foreground)]">{checkedLine()}</p>
        </div>
      </div>
    </section>
  );
}
