'use client';

import { useState } from 'react';
import Link from '@/link';
import { ArrowUpRight } from 'lucide-react';
import { ActivityRow } from '@/components/activity-row';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import { useFeed } from '@/lib/use-feed';
import type { ActivityEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Everything that has happened to this deck.
 *
 * The wallet has always generated a full history for every deck and had
 * nowhere to show it: eight rows at the foot of the Cash tab, and a second
 * side of the marketplace tape behind a switch. So a collectible wallet filed
 * "what happened to my collection" under somebody else's marketplace, and the
 * detail screen each event has — `/activity/[id]`, which every row already
 * links to — was reachable from almost nowhere.
 *
 * Grouped by day, because a ledger is read by when. Split three ways, because
 * the two halves of what this app holds are cards and money and a collector
 * reconciling one does not want the other in the way.
 */

type Side = 'all' | 'items' | 'cash';

const SIDES: { id: Side; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'items', label: 'Collectibles' },
  { id: 'cash', label: 'Cash' },
];

/** How many before the screen asks whether you meant it. */
const PAGE = 40;

export default function ActivityPage() {
  const account = useAccount();
  const feed = useFeed(account.id);
  const [side, setSide] = useState<Side>('all');
  const [shown, setShown] = useState(PAGE);

  const entries = feed.filter((e) => (side === 'all' ? true : side === 'items' ? e.collectibleId : !e.collectibleId));
  const page = entries.slice(0, shown);
  const days = groupByDay(page);

  return (
    <Screen
      back="/collection"
      title="Activity"
      eyebrow={account.name}
      action={
        <Button variant="secondary" size="sm" className="h-9 rounded-full px-3.5" asChild>
          <Link href="/market/activity">
            Everyone
            <ArrowUpRight className="size-3.5" />
          </Link>
        </Button>
      }
      sticky={
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4">
          {SIDES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={side === option.id}
              onClick={() => {
                setSide(option.id);
                setShown(PAGE);
              }}
              className={cn(
                'h-9 shrink-0 rounded-full px-4 text-[0.85rem] font-semibold transition-colors',
                side === option.id
                  ? 'bg-brand text-primary-foreground'
                  : 'bg-surface text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-4 pt-2">
        {entries.length === 0 ? (
          <EmptyState
            title="Nothing here yet"
            body={
              side === 'cash'
                ? `No money has moved in or out of ${account.name}.`
                : side === 'items'
                  ? `Nothing has arrived in or left ${account.name}.`
                  : `${account.name} has not done anything yet. Whatever it does turns up here.`
            }
            action={{ label: 'Look around the catalog', href: '/market' }}
          />
        ) : (
          <>
            {days.map(([day, rows]) => (
              <section key={day} className="flex flex-col gap-1.5">
                <h2 className="px-0.5 text-[0.7rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                  {day}
                </h2>
                <ul className="flex flex-col gap-1.5">
                  {rows.map((entry) => (
                    <li key={entry.id}>
                      <ActivityRow entry={entry} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {shown < entries.length ? (
              <Button variant="secondary" size="xl" className="w-full" onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(PAGE, entries.length - shown)} more
              </Button>
            ) : (
              <p className="pb-2 text-center text-[0.72rem] text-muted-foreground tabular-nums">
                {entries.length} {entries.length === 1 ? 'movement' : 'movements'} in all
              </p>
            )}
          </>
        )}
      </div>
    </Screen>
  );
}

/**
 * By day, newest first, in the order the feed already is.
 *
 * Today and yesterday get their names because a date nobody has to work out is
 * a date nobody reads twice.
 */
function groupByDay(entries: ActivityEntry[]): [string, ActivityEntry[]][] {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const out = new Map<string, ActivityEntry[]>();

  for (const entry of entries) {
    const day = entry.at.slice(0, 10);
    const label = day === today ? 'Today' : day === yesterday ? 'Yesterday' : formatDate(entry.at);
    out.set(label, [...(out.get(label) ?? []), entry]);
  }

  return [...out.entries()];
}
