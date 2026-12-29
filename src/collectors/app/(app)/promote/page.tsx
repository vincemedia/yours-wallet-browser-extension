'use client';

import { useState } from 'react';
import Image from '@/image';
import { toast } from 'sonner';
import { Check, Megaphone, Sparkles, Trash2 } from 'lucide-react';
import { MoneyRows } from '@/components/market/trade-rows';
import { Screen } from '@/components/shell/screen';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { collectionBySlug, getCollectible } from '@/lib/data/collections';
import {
  DURATIONS,
  daysLeft,
  isLive,
  priceInBsv,
  priceOf,
  promotable,
  roomIn,
  SLOTS,
  type SlotKind,
} from '@/lib/data/slots';
import { formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Buying a place at the top of Explore.
 *
 * Every collecting app has sponsored slots and almost none of them will sell
 * you one — they are a thing that happens to you, arranged somewhere you
 * cannot see, by people with a different phone number. This is the same
 * inventory, on the shelf, priced per day, bought in four taps by whoever is
 * holding the set.
 *
 * The constraint that makes it survivable is on the data rather than the copy:
 * you can only promote a set you actually hold something from, and the thing
 * promoted is a set in this catalogue, not a link and not an image somebody
 * uploaded. A sponsored card can therefore be wrong about its emphasis and
 * never wrong about what it is.
 */
export default function PromotePage() {
  const account = useAccount();
  const sponsorships = useApp((s) => s.sponsorships);
  const sponsor = useApp((s) => s.sponsor);
  const unsponsor = useApp((s) => s.unsponsor);
  const charge = useApp((s) => s.charge);

  const held = new Set([...account.ownedIds].map((id) => getCollectible(id)?.collection).filter(Boolean) as string[]);
  const sets = promotable(held);

  const [kind, setKind] = useState<SlotKind>('featured');
  const [slug, setSlug] = useState(sets[0]?.slug ?? '');
  const [days, setDays] = useState<number>(7);
  const [headline, setHeadline] = useState('');
  const [confirming, setConfirming] = useState(false);

  const set = collectionBySlug.get(slug);
  const usdPrice = priceOf(kind, days);
  const bsv = priceInBsv(usdPrice);
  const room = roomIn(kind, sponsorships);
  const balance = account.assets.find((a) => a.id === 'bsv')?.balance ?? 0;
  const ready = Boolean(set) && room > 0 && balance >= bsv;

  const mine = sponsorships.filter((s) => isLive(s));

  function buy() {
    if (!set) return;
    charge(account.id, 'bsv', bsv, `${SLOTS[kind].name} · ${set.name}`);
    sponsor({
      kind,
      collection: set.slug,
      headline: kind === 'story' ? headline.trim() || undefined : undefined,
      by: account.name,
      since: new Date().toISOString(),
      days,
      usd: usdPrice,
    });
    setConfirming(false);
    setHeadline('');
    toast.success(`${set.name} is on Explore`, {
      description: `${SLOTS[kind].name} · ${days === 1 ? 'a day' : days === 7 ? 'a week' : 'a month'}`,
    });
  }

  if (!sets.length) {
    return (
      <Screen back="/market" title="Promote a set" eyebrow="Catalog">
        <p className="px-6 pt-16 text-center text-[0.9rem] text-pretty text-muted-foreground">
          You can only promote a set you hold something from. Buy or claim one card and the slots open up.
        </p>
      </Screen>
    );
  }

  return (
    <Screen back="/market" title="Promote a set" eyebrow="Catalog">
      <div className="flex flex-col gap-6 px-4 pt-2">
        {mine.length ? (
          <section className="flex flex-col gap-2">
            <h2 className="px-0.5 text-[0.95rem] font-bold">Running now</h2>
            <ul className="flex flex-col gap-1.5">
              {mine.map((s) => {
                const c = collectionBySlug.get(s.collection);
                if (!c) return null;
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-2.5">
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
                      <Image src={c.cardArt.thumb} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] leading-tight font-semibold">{c.name}</span>
                      <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
                        {SLOTS[s.kind].name} · {daysLeft(s)} day
                        {daysLeft(s) === 1 ? '' : 's'} left · {formatUsd(s.usd)}
                      </span>
                    </span>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="shrink-0 rounded-full"
                      aria-label={`Stop promoting ${c.name}`}
                      onClick={() => {
                        unsponsor(s.id);
                        toast('Taken down', {
                          description: `${c.name} is off Explore. The rest of the term is not refunded.`,
                        });
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {/* ------------------------------------------------------- the slot */}
        <section className="flex flex-col gap-2.5">
          <Heading title="Where" />
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(SLOTS) as SlotKind[]).map((id) => {
              const spec = SLOTS[id];
              const left = roomIn(id, sponsorships);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setKind(id)}
                  aria-pressed={kind === id}
                  disabled={left === 0 && kind !== id}
                  className={cn(
                    'rounded-2xl p-3.5 text-left transition-colors disabled:opacity-50',
                    kind === id
                      ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset'
                      : 'bg-surface hover:bg-secondary',
                  )}
                >
                  <span className="block text-[0.9rem] font-bold">{spec.name}</span>
                  <span className="mt-0.5 block text-[0.72rem] text-pretty text-muted-foreground">{spec.blurb}</span>
                  <span className="mt-1.5 block text-[0.72rem] font-semibold tabular-nums">
                    {formatUsd(spec.daily)}/day · {left === 0 ? 'full' : `${left} free`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* -------------------------------------------------------- the set */}
        <section className="flex flex-col gap-2.5">
          <Heading title="What" hint="Sets you hold something from" />
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {sets.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSlug(c.slug)}
                aria-pressed={slug === c.slug}
                className={cn(
                  'w-[6.5rem] shrink-0 rounded-2xl p-2 text-left transition-colors',
                  slug === c.slug
                    ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset'
                    : 'bg-surface hover:bg-secondary',
                )}
              >
                <span className="relative block aspect-square w-full overflow-hidden rounded-xl">
                  <Image src={c.cardArt.thumb} alt="" fill sizes="104px" className="object-cover" />
                </span>
                <span className="mt-1.5 block truncate text-[0.74rem] font-semibold">{c.name}</span>
              </button>
            ))}
          </div>
        </section>

        {kind === 'story' ? (
          <section className="flex flex-col gap-2.5">
            <Heading title="What it says" hint="One line. Left blank, the set's own is used" />
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value.slice(0, 64))}
              placeholder={set ? `Why ${set.name} is worth a look` : 'Your headline'}
              aria-label="Headline"
              className="h-12 w-full rounded-2xl bg-surface px-4 text-[0.95rem] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </section>
        ) : null}

        {/* --------------------------------------------------- how long for */}
        <section className="flex flex-col gap-2.5">
          <Heading title="How long" hint="A week is six days' money; a month, twenty-four" />
          <div className="grid grid-cols-3 gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d.days}
                type="button"
                onClick={() => setDays(d.days)}
                aria-pressed={days === d.days}
                className={cn(
                  'rounded-2xl p-3 text-center transition-colors',
                  days === d.days
                    ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset'
                    : 'bg-surface hover:bg-secondary',
                )}
              >
                <span className="block text-[0.82rem] font-semibold">{d.label}</span>
                <span className="mt-0.5 block text-[0.78rem] font-bold tabular-nums">
                  {formatUsd(priceOf(kind, d.days))}
                </span>
              </button>
            ))}
          </div>
        </section>

        <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-ink" />
          <p className="text-[0.78rem] leading-snug text-pretty text-muted-foreground">
            Every rented slot is labelled Sponsored, and sits alongside the editorial picks rather than in place of
            them. Nobody can buy the whole rail.
          </p>
        </div>

        <Button variant="brand" size="xl" className="w-full" disabled={!ready} onClick={() => setConfirming(true)}>
          <Megaphone className="size-4" />
          {room === 0 ? 'That slot is full' : balance < bsv ? 'Not enough BSV' : `Take it for ${formatUsd(usdPrice)}`}
        </Button>
      </div>

      <BottomSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={set ? set.name : 'Promote'}
        description={`${SLOTS[kind].name} · ${days === 1 ? 'one day' : days === 7 ? 'one week' : 'one month'}`}
      >
        <MoneyRows
          rows={[
            {
              label: SLOTS[kind].name,
              hint: `${days} day${days === 1 ? '' : 's'}`,
              value: -bsv,
            },
            {
              label: 'Network fee',
              value: -0.0000042,
              display: 'Under a cent',
              muted: true,
            },
          ]}
          total={{ label: 'You pay', value: bsv, tone: 'spend' }}
        />
        <p className="px-1 text-[0.78rem] text-pretty text-muted-foreground">
          Goes live immediately and comes down on its own. You can take it down early; the rest of the term is not
          refunded.
        </p>
        <Button variant="brand" size="xl" className="w-full" onClick={buy}>
          <Check className="size-4" />
          Put it up
        </Button>
      </BottomSheet>
    </Screen>
  );
}

function Heading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-0.5">
      <h2 className="text-[0.95rem] font-bold">{title}</h2>
      {hint ? <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
