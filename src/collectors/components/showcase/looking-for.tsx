'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { askingPrice } from '@/lib/data/market';
import { missingFor, wantsOf } from '@/lib/data/wants';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useWanted } from '@/lib/use-wants';
import type { Account, Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The other half of a showcase.
 *
 * A collection page says what somebody has, which is the half that is already
 * easy — the artwork does it. What makes a showcase useful to the person
 * reading it is the half nobody publishes: what they are still short of. A
 * wall of cards is a brag; a wall of cards next to a list of gaps is an
 * invitation, and the two together are the whole of why a collector sends
 * anyone this link.
 *
 * So the list is matched against your own holdings as you read it. The cards
 * you happen to own are ringed in green and counted, and the offer is drafted
 * from the overlap — you never assemble a trade here, you confirm one that the
 * two lists already implied.
 *
 * Your own list is the same section in editing clothes. The heart on a card is
 * where things get added; this is where you see what you asked for and take
 * something back off.
 */
export function LookingFor({ account, mine }: { account: Account; mine: boolean }) {
  const viewer = useAccount();
  const yours = useWanted();
  const propose = useApp((s) => s.propose);
  const [editing, setEditing] = useState(false);
  const [offered, setOffered] = useState(false);

  /**
   * Yours is kept; everybody else's is seeded off what they already hold —
   * and so is yours, until you touch it.
   *
   * An empty want list on your own showcase is the worst version of this
   * screen: it teaches nothing about what the section is for, and the one
   * person who cannot see a filled one is the person deciding whether to fill
   * one. So the deck starts with the gaps it is furthest into, exactly as
   * every other collector's does, and the first edit writes that list down as
   * yours.
   */
  const ids = mine ? yours.ids : wantsOf(account.handle);
  const wants = ids.map(getCollectible).filter(Boolean) as Collectible[];
  if (!wants.length && !mine) return null;

  // What you are holding that they are after — the half of the swap you bring.
  const youHold = mine ? [] : wants.filter((i) => viewer.ownedIds.has(i.id));

  function offer() {
    // Their side: the dearest thing they hold that you are short of, and
    // failing that the dearest thing they hold at all. A proposal with nothing
    // on their side of it is a gift, and a gift is a different screen.
    const missing = missingFor(viewer.ownedIds);
    const theirs = (account.owns.map(getCollectible).filter(Boolean) as Collectible[])
      .filter((i) => !viewer.ownedIds.has(i.id))
      .sort((a, b) => askingPrice(b) - askingPrice(a));
    const take = theirs.find((i) => missing.has(i.id)) ?? theirs[0];
    if (!take) return;

    const give = youHold.slice(0, 3);
    propose(viewer.id, {
      counterparty: account.name,
      counterpartyHandle: account.handle,
      yours: give.map((i) => i.id),
      theirs: [take.id],
      note: `Off your want list: ${give.map((i) => i.shortName).join(', ')} for ${take.shortName}.`,
    });
    setOffered(true);
    toast.success('Offer sent', {
      description: `${give.length === 1 ? give[0].shortName : `${give.length} of yours`} for ${take.shortName}`,
    });
  }

  return (
    <section className="mt-8">
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <h2 className="text-[0.95rem] font-bold">
          Looking for
          {wants.length ? (
            <span className="ml-2 text-[0.72rem] font-normal text-[var(--tint-muted-foreground)] tabular-nums">
              {wants.length}
            </span>
          ) : null}
        </h2>
        {mine && wants.length ? (
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className="shrink-0 text-[0.74rem] font-semibold text-[var(--tint-muted-foreground)] transition-colors hover:text-[var(--tint-foreground)]"
          >
            {editing ? 'Done' : 'Edit'}
          </button>
        ) : null}
      </div>

      {wants.length ? (
        <>
          <ul className="grid grid-cols-4 gap-2">
            {wants.map((item) => {
              const held = youHold.includes(item);
              return (
                <li key={item.id} className="relative">
                  <Link
                    href={`/collectible/${encodeURIComponent(item.id)}`}
                    className={cn(
                      // A touch less rounding than a card elsewhere: the ring
                      // is a border drawn on the artwork, and the rounder the
                      // corner the more of the picture it eats.
                      'relative block aspect-square overflow-hidden rounded-lg',
                      // Held ones are the point of the list, so they are the
                      // only ones at full strength.
                      held && 'ring-2 ring-[var(--brand-mint)]',
                      !held && !mine && 'opacity-70 saturate-[0.85]',
                    )}
                  >
                    <Image
                      src={item.thumb}
                      alt={item.name}
                      fill
                      sizes="(max-width: 448px) 23vw, 96px"
                      className="object-cover"
                    />
                    {held ? (
                      <span className="absolute right-0.5 bottom-0.5 grid size-4.5 place-items-center rounded-full bg-[var(--brand-mint)] text-black">
                        <Check className="size-3" strokeWidth={3.5} />
                      </span>
                    ) : null}
                  </Link>
                  {mine && editing ? (
                    <button
                      type="button"
                      onClick={() => yours.toggle(item.id)}
                      aria-label={`Stop looking for ${item.shortName}`}
                      className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-destructive text-white ring-2 ring-[var(--tint-bg)] transition-transform hover:scale-110"
                    >
                      <X className="size-3.5" strokeWidth={3} />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {youHold.length ? (
            <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-3">
              <p className="min-w-0 flex-1 text-[0.8rem] text-pretty">
                You hold <span className="font-bold tabular-nums">{youHold.length}</span>{' '}
                {youHold.length === 1 ? 'card' : 'cards'} on this list.
              </p>
              <Button
                variant="tint"
                size="sm"
                className="h-9 shrink-0 rounded-full px-3.5"
                disabled={offered}
                onClick={offer}
              >
                {offered ? (
                  <>
                    <Check className="size-3.5" />
                    Offered
                  </>
                ) : (
                  <>
                    <ArrowLeftRight className="size-3.5" />
                    Offer a swap
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.82rem] text-pretty text-[var(--tint-muted-foreground)]">
          Nothing on it yet. Tap the heart on any card you do not own and it turns up here, where whoever holds it can
          see it.
        </p>
      )}
    </section>
  );
}
