'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import Link from '@/link';
import { ArrowUpRight, AtSign, Check, ChevronDown, Sparkles, TriangleAlert, X } from 'lucide-react';
import { MoneyRows } from '@/components/market/trade-rows';
import { Screen } from '@/components/shell/screen';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { checkHandle, costOf, formatHandlePrice, MAX_LENGTH, renewsOn, tiers } from '@/lib/data/handles';
import { BSV_USD } from '@/lib/data/market';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Renting a name.
 *
 * Every deck ships with a handle it did not choose and keeps it for nothing.
 * This is the other kind: one you pick, priced by how short it is, because
 * length is the only honest measure of scarcity in a namespace — there are
 * twenty-six one-letter handles and there will never be more.
 *
 * Rented rather than sold, and the screen says so in the one place it matters:
 * the renewal date sits next to the name rather than in a receipt. A namespace
 * sold outright is a namespace squatted forever, which in a collecting app
 * means nobody can be found.
 *
 * The price appears as you type, not after you submit. Somebody deciding
 * between five characters and six is making a pricing decision, and making
 * them commit to a name before showing them what it costs is the oldest trick
 * in the shop and not one this app is going to do.
 */
export default function HandlePage() {
  const account = useAccount();
  const plans = useApp((s) => s.handlePlans);
  const rentHandle = useApp((s) => s.rentHandle);
  const releaseHandle = useApp((s) => s.releaseHandle);
  const charge = useApp((s) => s.charge);

  const plan = plans[account.id];
  const free = account.handle.split('@')[0];

  const [query, setQuery] = useState('');
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [confirming, setConfirming] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [about, setAbout] = useState(false);

  const check = query.trim() ? checkHandle(query, { current: plan?.name }) : null;
  const price = check?.ok ? (billing === 'yearly' ? check.yearly : check.monthly) : 0;
  const bsv = account.assets.find((a) => a.id === 'bsv');
  const short = price / BSV_USD - (bsv?.balance ?? 0);

  function rent() {
    if (!check?.ok) return;
    charge(account.id, 'bsv', price / BSV_USD, `@${check.name} · ${billing === 'yearly' ? 'a year' : 'a month'}`);
    rentHandle(account.id, {
      name: check.name,
      monthly: check.monthly,
      billing,
      since: new Date().toISOString(),
      // Never the name being replaced — the free one, so letting go always
      // lands somewhere that cannot itself be let go.
      fallback: plan?.fallback ?? free,
    });
    setConfirming(false);
    setQuery('');
    toast.success(`@${check.name} is yours`, {
      description: `${formatHandlePrice(price)} ${billing === 'yearly' ? 'a year' : 'a month'} · renews automatically`,
    });
  }

  function release() {
    if (!plan) return;
    releaseHandle(account.id);
    setReleasing(false);
    toast(`@${plan.name} released`, {
      description: `${account.name} is @${plan.fallback} again.`,
      action: {
        label: 'Undo',
        onClick: () => rentHandle(account.id, plan),
      },
    });
  }

  return (
    <Screen back="/settings" title="Your handle" eyebrow={account.name}>
      <div className="flex flex-col gap-6 px-4 pt-2">
        {/* What this deck goes by today. */}
        <section className="rounded-[1.5rem] bg-surface p-4">
          <p className="text-[0.66rem] font-medium tracking-wide text-muted-foreground uppercase">In use</p>
          <p className="text-display mt-1 text-[1.6rem] leading-none break-all">{account.handle}</p>
          {plan ? (
            <>
              <p className="mt-2 text-[0.78rem] text-muted-foreground tabular-nums">
                {formatHandlePrice(costOf(plan))} {plan.billing === 'yearly' ? 'a year' : 'a month'} · renews{' '}
                {renewsOn(plan.since, plan.billing)}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="rounded-full bg-[var(--brand-mint)]/15 px-2.5 py-1 text-[0.66rem] font-bold text-brand-ink">
                  Rented
                </span>
                <button
                  type="button"
                  onClick={() => setReleasing(true)}
                  className="ml-auto text-[0.76rem] font-semibold text-muted-foreground transition-colors hover:text-destructive"
                >
                  Let it go
                </button>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[0.78rem] text-muted-foreground">Free forever, and nobody can take it off you.</p>
          )}
        </section>

        {/* The search. */}
        <section className="flex flex-col gap-2.5">
          <div className="px-0.5">
            <h2 className="text-[0.95rem] font-bold">{plan ? 'Change it' : 'Pick your own'}</h2>
            <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">
              Shorter is rarer, and priced that way. A year costs ten months.
            </p>
          </div>

          <SearchField
            value={query}
            onChange={(next) =>
              setQuery(
                next
                  .toLowerCase()
                  .replace(/[^a-z0-9_]/g, '')
                  .slice(0, MAX_LENGTH),
              )
            }
            placeholder="yourname"
          />

          {check ? (
            check.ok ? (
              <>
                {/* Arrives rather than appears. The moment a name turns out to
                    be free is the one beat in this screen worth marking, and
                    it costs one spring. */}
                <motion.div
                  key={check.name}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="flex items-center gap-3 rounded-2xl bg-[var(--brand-mint)]/10 p-3.5 ring-1 ring-[var(--brand-mint)]/30 ring-inset"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-primary-foreground">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.95rem] font-semibold">{check.name}@yours.org</span>
                    <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                      {check.name.length} {check.name.length === 1 ? 'character' : 'characters'} · free to take
                    </span>
                  </span>
                </motion.div>

                {/* Two terms, both priced, neither hidden behind the other. */}
                <div className="grid grid-cols-2 gap-2">
                  <Term
                    label="Monthly"
                    price={formatHandlePrice(check.monthly)}
                    note="per month"
                    on={billing === 'monthly'}
                    onSelect={() => setBilling('monthly')}
                  />
                  <Term
                    label="Yearly"
                    price={formatHandlePrice(check.yearly)}
                    note="two months free"
                    on={billing === 'yearly'}
                    onSelect={() => setBilling('yearly')}
                  />
                </div>

                <Button
                  variant="brand"
                  size="xl"
                  className="w-full"
                  disabled={short > 0}
                  onClick={() => setConfirming(true)}
                >
                  <AtSign className="size-4" />
                  {short > 0 ? 'Not enough BSV' : `Take ${check.name} for ${formatHandlePrice(price)}`}
                </Button>
                {short > 0 ? (
                  <Link
                    href="/coins/swap?to=bsv"
                    className="mx-auto flex items-center gap-1 py-1 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Swap something into BSV
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                ) : null}
              </>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
                <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p className="min-w-0 text-[0.82rem] leading-snug text-pretty">
                  {check.error}
                  {check.suggestion ? (
                    <>
                      {' · '}
                      <button
                        type="button"
                        onClick={() => setQuery(check.suggestion!)}
                        className="font-semibold text-brand-ink underline underline-offset-2"
                      >
                        try {check.suggestion}
                      </button>
                    </>
                  ) : null}
                </p>
              </div>
            )
          ) : (
            <PriceCurve />
          )}
        </section>

        {/* One line, and a way into the rest of it. The paragraph that used
            to be here said four true things in a row, which on a screen whose
            job is a text field and a price is four things nobody reads. */}
        <p className="flex items-center justify-center gap-2 text-[0.8rem] text-muted-foreground">
          <Sparkles className="size-3.5 shrink-0 text-brand-ink" />
          Your handle is how people reach you.{' '}
          <button
            type="button"
            onClick={() => setAbout(true)}
            className="font-semibold text-brand-ink underline underline-offset-2 transition-opacity hover:opacity-80"
          >
            What you are renting
          </button>
        </p>
      </div>

      <AboutHandles open={about} onOpenChange={setAbout} />

      <BottomSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={check?.ok ? `${check.name}@yours.org` : 'Handle'}
        description={billing === 'yearly' ? 'Twelve months' : 'One month'}
      >
        {check?.ok ? (
          <>
            <MoneyRows
              rows={[
                {
                  label: `${check.name}@yours.org`,
                  hint: billing === 'yearly' ? 'a year' : 'a month',
                  value: -(price / BSV_USD),
                },
                {
                  label: 'Network fee',
                  value: -0.0000042,
                  display: 'Under a cent',
                  muted: true,
                },
              ]}
              total={{ label: 'You pay', value: price / BSV_USD, tone: 'spend' }}
            />
            <p className="px-1 text-[0.78rem] text-pretty text-muted-foreground">
              Renews on its own until you let it go. {account.handle} stays yours either way, and is where you land if
              you do.
            </p>
            <Button variant="brand" size="xl" className="w-full" onClick={rent}>
              <AtSign className="size-4" />
              Take it
            </Button>
          </>
        ) : null}
      </BottomSheet>

      <BottomSheet
        open={releasing}
        onOpenChange={setReleasing}
        title={plan ? `Let @${plan.name} go?` : 'Let it go?'}
        description="It goes back to the pool straight away."
      >
        <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="text-[0.82rem] leading-snug text-pretty">
            Anybody can take it the moment you do, including whoever has been waiting for it. {account.name} goes back
            to @{plan?.fallback}, and links to the old showcase stop working.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="xl" className="flex-1" onClick={() => setReleasing(false)}>
            Keep it
          </Button>
          <Button variant="destructive" size="xl" className="flex-1" onClick={release}>
            Let it go
          </Button>
        </div>
      </BottomSheet>
    </Screen>
  );
}

function Term({
  label,
  price,
  note,
  on,
  onSelect,
}: {
  label: string;
  price: string;
  note: string;
  on: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={on}
      className={cn(
        'rounded-2xl p-3.5 text-left transition-colors',
        on ? 'bg-accent ring-2 ring-[var(--brand-mint)] ring-inset' : 'bg-surface hover:bg-secondary',
      )}
    >
      <span className="block text-[0.72rem] text-muted-foreground">{label}</span>
      <span className="mt-0.5 block text-[1.05rem] font-bold tabular-nums">{price}</span>
      <span className="mt-0.5 block text-[0.68rem] text-muted-foreground">{note}</span>
    </button>
  );
}

/**
 * The price of a name, as a shape.
 *
 * Shut, it is the one fact worth carrying: shorter costs more, and here is
 * where the two ends of that are. A seven-row table of prices is the answer to
 * a question nobody has asked yet, and it was sitting above the fold on a
 * screen whose job is a text field.
 *
 * Bars rather than numbers, because the thing being explained is a curve. Log
 * heights: linear ones would draw six invisible bars next to one, since a
 * one-letter handle is a hundred and seventy times the price of a seven.
 */
function PriceCurve() {
  const [open, setOpen] = useState(false);
  const cheapest = tiers[tiers.length - 1];
  const dearest = tiers[0];
  const top = Math.log(dearest.monthly + 1);

  return (
    // The hover sits on the card, not on the button inside it: open, the list
    // is part of the same control and a highlight that stops at the fold reads
    // as two things that happen to be touching.
    <div className="group/curve overflow-hidden rounded-2xl bg-surface transition-colors hover:bg-secondary">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full flex-col gap-3 p-3.5 text-left"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Priced by length
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-soft)]',
              open && 'rotate-180',
            )}
          />
        </span>

        {/* Dearest on the left, falling to the right. `tiers` runs shortest
            first, which is already the expensive end, so this is the order it
            is in: a curve that climbs rightward would be saying the opposite
            of what the prices do. */}
        <span className="flex items-end gap-1.5">
          {tiers.map((tier) => (
            <span
              key={tier.length}
              title={`${tier.length === 7 ? '7 or more' : tier.length} ${
                tier.length === 1 ? 'character' : 'characters'
              } · ${formatHandlePrice(tier.monthly)} a month`}
              className="min-w-0 flex-1 rounded-t-[3px] bg-[var(--brand-mint)]/60 transition-colors hover:bg-[var(--brand-mint)]"
              style={{ height: `${8 + (Math.log(tier.monthly + 1) / top) * 40}px` }}
            />
          ))}
        </span>

        <span className="flex items-baseline justify-between gap-3 text-[0.72rem]">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{formatHandlePrice(dearest.monthly)}</span> one
            character
          </span>
          <span className="text-muted-foreground">
            7 or more{' '}
            <span className="font-semibold text-foreground tabular-nums">{formatHandlePrice(cheapest.monthly)}</span>
          </span>
        </span>
      </button>

      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
        aria-hidden={!open}
      >
        <ul className="flex min-h-0 flex-col gap-1 overflow-hidden px-3.5 pb-3.5">
          {tiers.map((tier) => (
            <li key={tier.length} className="flex items-baseline justify-between gap-3 text-[0.82rem]">
              <span className="text-muted-foreground">
                {tier.length === 7 ? '7 or more' : tier.length} {tier.length === 1 ? 'character' : 'characters'}
              </span>
              <span className="font-semibold tabular-nums">
                {formatHandlePrice(tier.monthly)}
                <span className="ml-1 text-[0.72rem] font-normal text-muted-foreground">/mo</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** What a handle is, for anybody who wants the rest of it. */
const ABOUT = [
  {
    h: 'Where people send things',
    p: 'A handle is the address other collectors type instead of a key. Send to @name and it lands in whichever deck wears that name.',
  },
  {
    h: 'Where your showcase lives',
    p: 'It is also the page you send somebody: yours.org/@name, with whatever you have chosen to put on it. Change the handle and the page moves with it.',
  },
  {
    h: 'Rented, not sold',
    p: 'It renews by the month or the year. Let it go and your handle and your showcase both follow your free name back, nothing is lost, and the name returns to the pool for somebody else. A namespace sold outright is a namespace squatted forever, which in a collecting app means nobody can be found.',
  },
  {
    h: 'Shorter is scarcer',
    p: 'Length is the only honest measure of scarcity here. There are twenty-six one-letter handles and there will never be more, so that is what the price is counting.',
  },
];

function AboutHandles({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Handles"
      description="A name on the only namespace this app has."
      bodyClassName="pt-0"
    >
      {/* The header the sheet is named for: the mark at size, lit, over the
          brand's own gradient. A sheet about a name should open with one. */}
      <div className="relative mx-4 mb-5 overflow-hidden rounded-[1.4rem] bg-surface p-6">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(120% 90% at 20% -10%, rgba(161,255,139,0.3) 0%, rgba(0,0,0,0) 62%)',
          }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '13px 13px',
          }}
        />
        <div className="relative flex items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--brand-mint)]/15 text-brand-ink">
            <AtSign className="size-6" />
          </span>
          <p className="text-display text-[1.5rem] leading-none">yours.org</p>
        </div>
      </div>

      <div className="flex flex-col gap-5 px-4 pb-6 text-[0.86rem] leading-relaxed">
        {ABOUT.map((section) => (
          <section key={section.h}>
            <h3 className="font-bold">{section.h}</h3>
            <p className="mt-1 text-pretty text-muted-foreground">{section.p}</p>
          </section>
        ))}
      </div>
    </BottomSheet>
  );
}
