'use client';

import { useState } from 'react';
import Link from '@/link';
import { useRouter } from '@/navigation';
import { toast } from 'sonner';
import {
  Check,
  ChevronRight,
  Circle,
  Coins,
  Minus,
  Inbox,
  MessagesSquare,
  PackageOpen,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { PHASE_FEATURES, PHASE_LABELS, PHASE_SUMMARY, PHASES } from '@/lib/phase';
import { usePhaseStore } from '@/lib/stores/phase-store';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { formatToken } from '@/lib/format';
import { cn } from '@/lib/utils';

const ORDER = { now: 0, next: 1, later: 2 } as const;

/**
 * The demo bench.
 *
 * Two jobs in one screen. The phase switch decides which release this is
 * pretending to be and genuinely hides what is not in it, so a first release
 * can be shown to somebody without a commentary about what to ignore. The
 * switches under it reach the states seeded data cannot: an empty wallet, a
 * first run, a cleared set of hints.
 *
 * The checklist carries its reasoning on every row, because "why is that
 * Later" is the first question anybody asks of a roadmap, and a roadmap that
 * cannot answer it is a list of wishes. The short version: Later is not the
 * hard pile. Most of it is easier to build than the swap matcher. It is where
 * it is because shipping it means *running* something — a namespace, ad
 * operations, a market — and that is a different kind of commitment from
 * deploying something.
 *
 * Deliberately not hidden behind NODE_ENV. The reason this prototype gets
 * deployed is so somebody else can switch between Now, Next and Later
 * themselves; hiding the switch in the build they actually open would leave
 * them in whichever release they landed on with no way out.
 */
export default function DevPage() {
  const router = useRouter();
  const phase = usePhaseStore((s) => s.phase);
  const setPhase = usePhaseStore((s) => s.setPhase);
  const emptyDeck = usePhaseStore((s) => s.emptyDeck);
  const arrivals = usePhaseStore((s) => s.arrivals);
  const setArrivals = usePhaseStore((s) => s.setArrivals);
  const setEmptyDeck = usePhaseStore((s) => s.setEmptyDeck);
  const chats = usePhaseStore((s) => s.chats);
  const setChats = usePhaseStore((s) => s.setChats);

  const account = useAccount();
  const credit = useApp((s) => s.credit);
  const charge = useApp((s) => s.charge);
  const bsv = account.assets.find((a) => a.id === 'bsv');

  const setSeenIntro = useApp((s) => s.setSeenIntro);
  const reset = useApp((s) => s.reset);
  const seenCoach = useApp((s) => s.seenCoach);
  const resetCoach = useApp((s) => s.resetCoach);
  const [resetting, setResetting] = useState(false);

  const rank = ORDER[phase];
  // The selected release first, then what it inherits. Later releases are
  // omitted rather than greyed: this is a list of what is here, not a menu of
  // what is missing.
  const sections = [rank, ...[0, 1, 2].filter((i) => i < rank)];

  return (
    <Screen back="/settings" title="Demo bench" eyebrow="Not a product screen">
      <div className="flex flex-col gap-6 px-4 pt-2">
        {/* ------------------------------------------------- the release */}
        <section className="flex flex-col gap-2.5">
          <div className="px-0.5">
            <h2 className="text-[0.95rem] font-bold">Pretend this is</h2>
            <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">
              What is not in the selected release is actually hidden, not greyed out.
            </p>
          </div>

          <div className="flex gap-1 rounded-full bg-surface p-1">
            {PHASES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={phase === p}
                onClick={() => setPhase(p)}
                className={cn(
                  'flex-1 rounded-full px-3 py-2 text-[0.84rem] font-semibold transition-colors',
                  phase === p ? 'bg-brand text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {PHASE_LABELS[p]}
              </button>
            ))}
          </div>

          <p className="rounded-2xl bg-surface p-3.5 text-[0.82rem] leading-relaxed text-pretty text-muted-foreground">
            {PHASE_SUMMARY[phase]}
          </p>
        </section>

        {/* ----------------------------------------------- what is in it */}
        <section className="flex flex-col gap-3">
          {sections.map((index) => {
            const section = PHASES[index];
            const items = PHASE_FEATURES.filter((f) => f.phase === section);
            const current = index === rank;
            return (
              <div key={section} className="flex flex-col gap-1.5">
                <p className="px-0.5 text-[0.66rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  {PHASE_LABELS[section]}
                  {current ? null : <span className="normal-case opacity-60"> · carried over</span>}
                  <span className="ml-1.5 opacity-60 normal-case tabular-nums">{items.length}</span>
                </p>
                <ul className="flex flex-col gap-1.5">
                  {items.map((feature) => (
                    <li
                      key={feature.key}
                      className={cn('flex items-start gap-2.5 rounded-2xl bg-surface p-3', !current && 'opacity-70')}
                    >
                      <span
                        className={cn(
                          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full',
                          current ? 'bg-brand text-primary-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {current ? <Check className="size-2.5" strokeWidth={3.5} /> : <Circle className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.86rem] leading-tight font-semibold">{feature.label}</span>
                        {/* The reasoning, in the open rather than on hover: a
                            tooltip on a phone is a thing nobody finds. */}
                        <span className="mt-1 block text-[0.74rem] leading-snug text-pretty text-muted-foreground">
                          {feature.because}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        {/* -------------------------------------------------- the switches */}
        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[0.95rem] font-bold">States</h2>
          <div className="divide-y divide-border overflow-hidden rounded-[1.4rem] bg-surface">
            <label className="flex items-center gap-3 p-3.5">
              <Badge icon={PackageOpen} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold">Empty wallet</span>
                <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                  Holds nothing and has done nothing. The data is kept; this only stops the app seeing it
                </span>
              </span>
              <Switch checked={emptyDeck} onCheckedChange={setEmptyDeck} />
            </label>

            <label className="flex items-center gap-3 p-3.5">
              <Badge icon={Inbox} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold">Things turn up</span>
                <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                  A card, a sale or some money arrives every couple of minutes while the app is open. Off for anything
                  being recorded
                </span>
              </span>
              <Switch checked={arrivals} onCheckedChange={setArrivals} />
            </label>

            <label className="flex items-center gap-3 p-3.5">
              <Badge icon={MessagesSquare} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold">Conversations already going</span>
                <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                  Six threads with people the rest of the app knows. Off shows what Community looks like before anybody
                  writes to you
                </span>
              </span>
              <Switch checked={chats} onCheckedChange={setChats} />
            </label>

            <Row
              icon={Sparkles}
              label="Run the first-run intro"
              hint="Forgets that the welcome was seen, and goes there"
              onSelect={() => {
                setSeenIntro(false);
                router.push('/welcome');
              }}
            />

            {/* Half the flows on the shelf stop at "not enough BSV", and the
                only way to get past that in a demo was to go and sell
                something. Ten in and ten out, on the deck you are in. */}
            <div className="flex items-center gap-3 p-3.5">
              <Badge icon={Coins} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold">Top up</span>
                <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                  {account.name} holds {formatToken(bsv?.balance ?? 0, 8)} BSV
                </span>
              </span>
              <span className="flex shrink-0 gap-1.5">
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Take ten BSV away"
                  disabled={(bsv?.balance ?? 0) < 10}
                  onClick={() => {
                    charge(account.id, 'bsv', 10, 'Demo bench');
                    toast('10 BSV taken back');
                  }}
                >
                  <Minus className="size-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Add ten BSV"
                  onClick={() => {
                    credit(account.id, 'bsv', 10, 'Demo bench');
                    toast.success('10 BSV added');
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </span>
            </div>

            <Row
              icon={RotateCcw}
              label="Bring back the hints"
              hint={seenCoach.length ? `${seenCoach.length} dismissed` : 'None dismissed'}
              onSelect={() => {
                resetCoach();
                toast.success('Hints are back');
              }}
            />
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[0.95rem] font-bold">Start over</h2>
          <div className="overflow-hidden rounded-[1.4rem] bg-surface">
            <button
              type="button"
              onClick={() => {
                if (!resetting) {
                  setResetting(true);
                  window.setTimeout(() => setResetting(false), 4000);
                  return;
                }
                reset();
                setResetting(false);
                toast.success('Demo restored', {
                  description: 'Decks, folders, offers and packs are as they were.',
                });
              }}
              className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
            >
              <Badge icon={Trash2} tone="destructive" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold text-destructive">
                  {resetting ? 'Tap again to restore' : 'Restore the demo'}
                </span>
                <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                  {resetting
                    ? 'Everything bought, swapped, listed or rented this session goes'
                    : 'Puts back every deck, folder, offer and pack as they shipped'}
                </span>
              </span>
            </button>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Look at
          </h2>
          <div className="divide-y divide-border overflow-hidden rounded-2xl bg-surface">
            <Link
              href="/settings/dev/cards"
              className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
            >
              <Badge icon={Printer} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.92rem] font-semibold">Seed card templates</span>
                <span className="block text-[0.74rem] text-muted-foreground">
                  All five at full size, with placeholder words
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        </section>
      </div>
    </Screen>
  );
}

function Row({
  icon: Icon,
  label,
  hint,
  onSelect,
}: {
  icon: typeof Sparkles;
  label: string;
  hint: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
    >
      <Badge icon={Icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] font-semibold">{label}</span>
        <span className="block text-[0.72rem] text-pretty text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

function Badge({ icon: Icon, tone }: { icon: typeof Sparkles; tone?: 'destructive' }) {
  return (
    <span
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-full',
        tone === 'destructive' ? 'bg-destructive/12 text-destructive' : 'bg-secondary text-foreground',
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}
