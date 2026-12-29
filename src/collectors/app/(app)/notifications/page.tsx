'use client';

import Link from '@/link';
import Image from '@/image';
import {
  Banknote,
  Bell,
  CalendarClock,
  CheckCheck,
  Gift,
  HandCoins,
  MessageCircle,
  Rocket,
  Tag,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { marketStats } from '@/lib/data/market';
import { notificationsFor } from '@/lib/data/notifications';
import { personaFor } from '@/lib/data/personas';
import { daysAgo } from '@/lib/data/market';
import { hashUnit } from '@/lib/rng';
import { useStanding } from '@/lib/use-standing';
import { useBids } from '@/lib/use-bids';
import { costOf, daysToRenewal, RENEWAL_WARNING_DAYS } from '@/lib/data/handles';
import { versus } from '@/lib/bids';
import { formatBsv, timeAgo } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import type { Notification } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The inbox.
 *
 * Everything here happened to something you hold or something you follow.
 * Nothing generic — a notification you did not ask for is the fastest way to
 * lose a collector, and the watchlist is the only reason this screen can be
 * useful rather than noisy.
 */
export default function NotificationsPage() {
  const account = useAccount();
  const seeded = notificationsFor(account.id);
  // What other people have said to this deck from its showcase, folded in
  // with the rest and sorted by when: an inbox that keeps its real messages
  // in a second list is two inboxes.
  const greetings = useApp((s) => s.greetings);
  const mine = account.handle.split('@')[0];
  // What the standing wants have caught. The whole point of putting a ceiling
  // on something is being told without having to look, so it arrives here
  // rather than only on the screen you set it from.
  const { hits } = useStanding();
  // Money somebody has committed against something you hold. The want list
  // tells you when a thing you are after lands; this is the same courtesy in
  // the other direction, and it was the half with no notification at all.
  const { good } = useBids();
  // A rented name that lapses is a name somebody else can take. The app knew
  // the date all along and only showed it on the screen you had to go
  // looking for.
  const plan = useApp((s) => s.handlePlans)[account.id];
  const dueIn = plan ? daysToRenewal(plan.since, plan.billing) : null;
  // What turned up while the app was open. First, because it is the only
  // thing on this screen that happened since you last looked at it.
  const inbox = useApp((s) => s.inbox).filter((n) => n.accountId === account.id);
  const all = [
    ...inbox,
    ...(plan && dueIn !== null && dueIn <= RENEWAL_WARNING_DAYS
      ? [
          {
            id: `renew_${plan.name}`,
            kind: 'renewal' as const,
            title:
              dueIn === 0
                ? `${plan.name}@yours.org renews today`
                : `${plan.name}@yours.org renews in ${dueIn} ${dueIn === 1 ? 'day' : 'days'}`,
            body: `${formatBsv(costOf(plan))} BSV ${plan.billing}. Let it lapse and the name goes back on the market.`,
            at: new Date().toISOString(),
            read: false,
            href: '/settings/handle',
          },
        ]
      : []),
    ...good.slice(0, 6).map((bid) => ({
      id: `bid_${bid.item.id}`,
      kind: 'bid' as const,
      title: `${bid.offer.from} bid ${formatBsv(bid.offer.price)} BSV on ${bid.item.shortName}`,
      body: versus(bid).text,
      at: bid.offer.madeAt,
      read: false,
      collectibleId: bid.item.id,
      href: '/offers',
    })),
    ...hits.map((hit) => ({
      id: `catch_${hit.item.id}`,
      kind: 'catch' as const,
      title: `${hit.item.shortName} listed at ${formatBsv(hit.price)} BSV`,
      body: `${
        hit.under >= 0.01 ? `${Math.round(hit.under * 100)}% under your ceiling` : 'On your ceiling'
      }${hit.seller ? ` · ${hit.seller}` : ''}`,
      // Stable and recent: a catch has no moment of its own, and stamping it
      // with now would reshuffle the inbox on every render.
      at: daysAgo(hashUnit(`catch:${hit.item.id}`) * 0.7),
      read: false,
      collectibleId: hit.item.id,
      href: '/wants',
    })),
    ...greetings
      .filter((g) => g.to === mine)
      .map((g) => ({
        id: g.id,
        kind: 'greeting' as const,
        title:
          g.kind === 'emoji'
            ? `${personaFor(g.from)?.name ?? g.from} reacted ${g.body}`
            : `${personaFor(g.from)?.name ?? g.from} says`,
        body: g.kind === 'emoji' ? 'On your showcase' : g.body,
        at: g.at,
        read: false,
        href: `/u/${g.from}`,
      })),
    ...seeded,
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  const read = useApp((s) => s.readNotifications);
  const markRead = useApp((s) => s.markRead);
  const markAllRead = useApp((s) => s.markAllRead);

  const items = all.map((n) => ({ ...n, read: n.read || read.includes(n.id) }));
  const unread = items.filter((n) => !n.read).length;

  return (
    <Screen
      back="/collection"
      title="Inbox"
      eyebrow={account.name}
      action={
        unread > 0 ? (
          <Button
            variant="secondary"
            size="icon-xl"
            aria-label="Mark all read"
            onClick={() => markAllRead(items.map((n) => n.id))}
          >
            <CheckCheck className="size-[1.1rem]" />
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-2 px-4 pt-2">
        {items.length === 0 ? (
          <EmptyState
            title="Nothing to tell you"
            body="Follow a few collections and we'll let you know when their floor moves or a drop goes live."
            action={{ label: 'Find collections', href: '/market' }}
          />
        ) : (
          items.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              onRead={() => markRead(notification.id)}
            />
          ))
        )}
      </div>
    </Screen>
  );
}

const ICONS = {
  offer: Tag,
  sale: Tag,
  drop: Rocket,
  floor: TrendingUp,
  trade: Tag,
  follow: Bell,
  greeting: MessageCircle,
  catch: Target,
  bid: HandCoins,
  renewal: CalendarClock,
  gift: Gift,
  payment: Banknote,
} as const;

function NotificationRow({ notification, onRead }: { notification: Notification; onRead: () => void }) {
  const item = notification.collectibleId ? getCollectible(notification.collectibleId) : undefined;
  const collection = notification.collection ? getCollection(notification.collection) : undefined;
  const falling =
    notification.kind === 'floor' && notification.collection && marketStats(notification.collection).change24h < 0;
  const Icon = falling ? TrendingDown : ICONS[notification.kind];

  const art = item?.thumb ?? collection?.cardArt.thumb;

  return (
    <Link
      href={notification.href ?? '#'}
      onClick={onRead}
      className={cn(
        'flex items-start gap-3 rounded-2xl p-3 transition-colors',
        notification.read ? 'bg-surface' : 'bg-accent',
      )}
    >
      {art ? (
        <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
          <Image src={art} alt="" fill sizes="44px" className="object-cover" />
        </span>
      ) : (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-background">
          <Icon className={cn('size-4', falling ? 'text-destructive' : 'text-brand-ink')} />
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] leading-tight font-semibold text-balance">{notification.title}</span>
        {/* Two lines. A message can run to two hundred and eighteen
            characters and an inbox is a list, not a correspondence. */}
        <span className="mt-0.5 line-clamp-2 block text-[0.76rem] text-pretty text-muted-foreground">
          {notification.body}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-[0.68rem] text-muted-foreground tabular-nums">{timeAgo(notification.at)}</span>
        {!notification.read ? <span className="size-2 rounded-full bg-brand" /> : null}
      </span>
    </Link>
  );
}
