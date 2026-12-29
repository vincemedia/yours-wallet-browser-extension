'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { toast } from 'sonner';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  HandCoins,
  Heart,
  MessageSquarePlus,
  PackageOpen,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Target,
  Trophy,
} from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { Conversations } from '@/components/chat/conversations';
import { EmptyState } from '@/components/empty-state';
import { PeopleSheet } from '@/components/community/people-sheet';
import { ProgressRing } from '@/components/progress-ring';
import { Thumb } from '@/components/collectible/thumb';
import { Stagger, StaggerItem } from '@/components/stagger';
import { Screen } from '@/components/shell/screen';
import { ScanButton } from '@/components/shell/scan-button';
import { FindButton } from '@/components/shell/find-button';
import { Button } from '@/components/ui/button';
import {
  activeNow,
  feedOf,
  followersOf,
  holdersOf,
  matchesFor,
  startedSets,
  suggestions,
  type Match,
  type Move,
} from '@/lib/data/community';
import { accounts } from '@/lib/data/accounts';
import { collectionSize } from '@/lib/data/collections';
import { usd } from '@/lib/data/market';
import { personaFor } from '@/lib/data/personas';
import { formatCompact, formatUsd } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useFollowPerson } from '@/lib/use-follow-person';
import { useThreads, useUnreadChats } from '@/lib/use-chat';
import { useStanding } from '@/lib/use-standing';
import { TradeProposed } from '@/components/market/trade-toast';
import { useBids } from '@/lib/use-bids';
import { useAccount } from '@/lib/use-account';
import { useWanted } from '@/lib/use-wants';
import { cn } from '@/lib/utils';

/**
 * Community.
 *
 * A social tab in a collecting app is not a feed with faces on it. What a
 * collector wants from other collectors is specific: somebody holding the one
 * card they have been chasing, who happens to want something sitting unloved
 * in their own deck. That is a fact the app can compute — both want lists are
 * already here — so the screen leads with it. Swaps that exist, drafted, with
 * a button on them.
 *
 * The feed comes after, because what the people you follow did is interesting
 * and almost never urgent. Every row in it is a thing you can do rather than a
 * thing you read: they listed it, so buy it; they want it, so offer it.
 *
 * Then the ways in for somebody who follows nobody yet, in the order they are
 * useful: people whose collection fits yours, the people furthest into the
 * sets you have started, and whoever has moved today. Search is in the header
 * for the case none of that applies — you know the handle, you just want the
 * person.
 */
export default function CommunityPage() {
  const account = useAccount();
  const wanted = useWanted();
  const { hits: caught } = useStanding();
  const bids = useBids();
  const following = useApp((s) => s.followedPeople);
  // One seam, so a follow pressed here says the same thing a follow pressed
  // in the people sheet or on a showcase does.
  const { toggle: toggleFollow } = useFollowPerson();
  const propose = useApp((s) => s.propose);
  // A proposal already sent survives a reload; the button has to as well, or
  // the screen invites you to send the same swap twice.
  const sent = useApp((s) => s.proposals)[account.id];
  const [searching, setSearching] = useState(false);
  const [writing, setWriting] = useState(false);
  const threads = useThreads();
  const unread = useUnreadChats();
  const [listing, setListing] = useState<'following' | 'followers' | null>(null);
  const [done, setDone] = useState<string[]>([]);

  const matches = matchesFor(account.ownedIds, wanted.set);
  const ranked = suggestions(account.ownedIds, wanted.set, following);
  const toFollow = ranked.slice(0, 8);
  // The pill offers the whole top ten, not the eight the list happens to draw.
  const topTen = ranked.slice(0, 10);
  const feed = feedOf(following).slice(0, 12);
  const sets = startedSets(account.ownedIds).slice(0, 3);
  const active = activeNow().slice(0, 10);
  // Seeded off the deck rather than the name it is wearing: renting a handle
  // should not change how many people follow you.
  const followers = followersOf(account.id);
  // Your own decks hold plenty and are not somebody to meet.
  const mine = new Set(accounts.map((a) => a.handle.split('@')[0]));

  function offer(match: Match) {
    propose(account.id, {
      counterparty: match.name,
      counterpartyHandle: match.handle,
      yours: match.theyWant.slice(0, 2).map((i) => i.id),
      theirs: match.youWant.slice(0, 2).map((i) => i.id),
      note: `Both our lists say this works. ${match.theyWant[0]?.shortName} for ${match.youWant[0]?.shortName}.`,
    });
    setDone((d) => [...d, match.handle]);
    toast.custom(
      () => (
        <TradeProposed
          mine={account}
          counterparty={match.name}
          counterpartyHandle={match.handle}
          offered={match.theyWant.slice(0, 2).map((i) => i.id)}
          wanted={match.youWant.slice(0, 2).map((i) => i.id)}
        />
      ),
      { duration: 5000 },
    );
  }

  return (
    <Screen
      large
      title="Community"
      eyebrow={account.name}
      action={
        <>
          <FindButton />
          <ScanButton />
        </>
      }
    >
      <div className="flex flex-col gap-7 px-4 pt-2 pb-4">
        {/* Who you know, as two numbers rather than two screens. */}
        <div className="flex gap-2">
          <Tally label="Following" value={following.length} onSelect={() => setListing('following')} />
          <Tally label="Followers" value={followers.length} onSelect={() => setListing('followers')} />
        </div>

        {/* ---------------------------------------------------- the talking */}
        <section className="flex flex-col gap-2.5">
          <Heading
            title="Conversations"
            count={threads.length}
            hint={
              // The count beside every other heading here is how many things
              // are in the list, so it is that here too. What you have not
              // read is a different fact and says so in words.
              unread
                ? `${unread} you have not opened`
                : threads.length
                  ? 'Anybody with a handle, whichever wallet they keep it in'
                  : undefined
            }
            action={
              <button
                type="button"
                onClick={() => setWriting(true)}
                className="flex shrink-0 items-center gap-1 text-[0.74rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                <MessageSquarePlus className="size-3.5" />
                New
              </button>
            }
          />
          <Conversations />
        </section>

        {/* The other half of the want list: the part that does not need
            anybody on the other side to coincide with you. A match is a lovely
            thing and it waits for a person; a ceiling waits for a listing. */}
        <Link
          href="/wants"
          className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 transition-colors hover:bg-secondary"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
            <Target className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-semibold">Your want list</span>
            <span className="block truncate text-[0.72rem] text-muted-foreground">
              {caught.length
                ? `${caught.length} under your ceiling right now`
                : 'Put a ceiling on one and the market gets watched for you'}
            </span>
          </span>
          {caught.length ? (
            <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[0.66rem] font-bold text-primary-foreground tabular-nums">
              {caught.length}
            </span>
          ) : null}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        {/* The other direction. A want list and an offers list are the same
            screen pointed opposite ways, and only one of them existed. */}
        <Link
          href="/offers"
          className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 transition-colors hover:bg-secondary"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
            <HandCoins className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] font-semibold">Offers on your cards</span>
            <span className="block truncate text-[0.72rem] text-muted-foreground">
              {bids.total > 0 ? `${formatUsd(usd(bids.total))} on the table` : 'Nobody has bid on anything yet'}
            </span>
          </span>
          {bids.good.length ? (
            <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[0.66rem] font-bold text-primary-foreground tabular-nums">
              {bids.good.length}
            </span>
          ) : null}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        {/* ---------------------------------------------------- the matches */}
        <section className="flex flex-col gap-2.5">
          <Heading
            title="Swaps on the table"
            count={matches.length}
            hint="They hold what you want, and want what you hold"
          />
          {matches.length ? (
            <Stagger as="ul" className="flex flex-col gap-2.5">
              {matches.slice(0, 5).map((match, i) => (
                <MatchCard
                  key={match.handle}
                  index={i}
                  match={match}
                  sent={
                    done.includes(match.handle) || Boolean(sent?.some((p) => p.counterpartyHandle === match.handle))
                  }
                  onOffer={() => offer(match)}
                />
              ))}
            </Stagger>
          ) : (
            <p className="rounded-2xl bg-surface p-3.5 text-[0.82rem] text-pretty text-muted-foreground">
              Nothing lines up yet. A swap needs both halves, so tap the heart on collectibles you are missing and the
              people holding them turn up here.
            </p>
          )}
        </section>

        {/* ------------------------------------------------------- the feed */}
        <section className="flex flex-col gap-2.5">
          <Heading title="Lately" count={feed.length} />
          {following.length ? (
            feed.length ? (
              <ul className="flex flex-col gap-1.5">
                {feed.map((move) => (
                  <MoveRow key={move.id} move={move} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-surface p-3.5 text-[0.82rem] text-muted-foreground">
                Quiet. Nobody you follow has moved in the last few days.
              </p>
            )
          ) : (
            <EmptyState
              title="You follow nobody yet"
              body="Follow a few collectors and what they buy, list and finish shows up here."
            >
              {/* One tap out of an empty screen. The faces are the argument —
                  a button that says "follow ten people" without showing you
                  which ten is a button nobody presses. */}
              <button
                type="button"
                onClick={() => {
                  const ten = topTen.map((m) => m.handle);
                  for (const handle of ten) {
                    if (!following.includes(handle)) toggleFollow(handle);
                  }
                  toast.success(`Following ${ten.length} collectors`, {
                    description: 'Their buys, listings and finished sets land here.',
                  });
                }}
                className="flex items-center gap-2.5 rounded-full bg-brand py-1.5 pr-4 pl-1.5 text-primary-foreground transition-[filter] hover:brightness-110"
              >
                <span className="flex -space-x-2">
                  {topTen.slice(0, 4).map((m) => (
                    <Face key={m.handle} handle={m.handle} size={26} />
                  ))}
                </span>
                <span className="text-[0.82rem] font-bold">Follow the top {topTen.length}</span>
              </button>
            </EmptyState>
          )}
        </section>

        {/* ------------------------------------------------- the ways in */}
        <section className="flex flex-col gap-2.5">
          {/* The directory lives at the head of the people, not behind a
              second magnifier in the header. Two of those side by side is one
              icon asking a question nobody can answer from the glyph: this
              one searches collectors and follows them, and the other one
              searches the whole wallet. */}
          <Heading
            title="Collectors to follow"
            hint="Ranked by how well your two decks fit"
            action={
              <button
                type="button"
                onClick={() => setSearching(true)}
                className="flex shrink-0 items-center gap-1 text-[0.74rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                <Search className="size-3.5" />
                All collectors
              </button>
            }
          />
          <ul className="flex flex-col gap-1.5">
            {toFollow.map((who) => (
              <SuggestionRow
                key={who.handle}
                match={who}
                following={following.includes(who.handle)}
                onToggle={() => toggleFollow(who.handle)}
              />
            ))}
          </ul>
        </section>

        {sets.length ? (
          <section className="flex flex-col gap-2.5">
            <Heading title="Deepest in your sets" hint="The people with spares of what you are missing" />
            <div className="flex flex-col gap-3">
              {sets.map((set) => (
                <div key={set.slug}>
                  <Link
                    href={`/collection/${set.slug}`}
                    className="mb-1.5 flex items-center gap-1.5 px-0.5 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Thumb
                      src={set.cardArt.thumb}
                      width={set.cardArt.width}
                      height={set.cardArt.height}
                      sizes="20px"
                      className="size-5"
                      radius="rounded-md"
                    />
                    {set.name}
                  </Link>
                  <ul className="flex flex-col gap-1.5">
                    {holdersOf(set.slug)
                      .filter((h) => !mine.has(h.handle))
                      .slice(0, 3)
                      .map((holder, i) => (
                        <li key={holder.handle}>
                          <Link
                            href={`/u/${holder.handle}`}
                            className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
                          >
                            <span className="w-4 shrink-0 text-center text-[0.78rem] font-bold text-muted-foreground tabular-nums">
                              {i + 1}
                            </span>
                            <Face handle={holder.handle} size={34} />
                            <span className="min-w-0 flex-1 truncate text-[0.88rem] font-semibold">{holder.name}</span>
                            <span className="shrink-0 text-[0.76rem] text-muted-foreground tabular-nums">
                              {holder.count} of {formatCompact(collectionSize(set))}
                            </span>
                            <ProgressRing value={holder.count / collectionSize(set)} size={26} stroke={3} />
                          </Link>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-2.5">
          <Heading title="Active today" hint="Whoever has moved in the last day" />
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {active.map((move) => (
              <Link
                key={move.handle}
                href={`/u/${move.handle}`}
                className="flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-surface p-2.5 transition-colors hover:bg-secondary"
              >
                <Face handle={move.handle} size={44} />
                <span className="w-full truncate text-center text-[0.74rem] font-semibold">{move.name}</span>
                <span className="w-full truncate text-center text-[0.66rem] text-muted-foreground">
                  {VERB[move.kind]}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <PeopleSheet open={searching} onOpenChange={setSearching} />

      <PeopleSheet open={writing} onOpenChange={setWriting} title="Message a collector" mode="message" />

      <PeopleSheet
        open={listing != null}
        onOpenChange={(next) => !next && setListing(null)}
        title={listing === 'followers' ? 'Your followers' : 'You follow'}
        only={listing === 'followers' ? followers : following}
      />
    </Screen>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * What somebody did, as a sentence.
 *
 * A verb and a name stuck together gets this wrong in two of five cases:
 * "opened a pack Pepe Homo" and "is after one 1245" are not things anybody
 * says. The row builds the whole clause instead, and the rail — which has no
 * name to put after the verb — gets the short form.
 */
function sentence(move: Move): string {
  const what = move.item?.shortName ?? move.collection?.name ?? 'something';
  switch (move.kind) {
    case 'bought':
      return `bought ${what}`;
    case 'listed':
      return `listed ${what}`;
    case 'opened':
      return `pulled ${what} from a pack`;
    case 'finished':
      return `finished ${what}`;
    case 'wants':
      return `is after ${what}`;
  }
}

/** The same thing without the object, for a face in a rail. */
const VERB: Record<Move['kind'], string> = {
  bought: 'bought one',
  listed: 'listed one',
  opened: 'opened a pack',
  finished: 'finished a set',
  wants: 'is after one',
};

/** Hours, said the way a person would. */
function when(hours: number): string {
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days}d ago`;
}

function Heading({
  title,
  count,
  hint,
  action,
}: {
  title: string;
  count?: number;
  hint?: string;
  /** A way into the whole of whatever the section is showing part of. */
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-0.5">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[0.95rem] font-bold">
          {title}
          {count ? (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-[0.68rem] font-bold text-muted-foreground tabular-nums">
              {count}
            </span>
          ) : null}
        </h2>
        {hint ? <p className="mt-0.5 text-[0.74rem] text-pretty text-muted-foreground">{hint}</p> : null}
      </div>
      {action ? <div className="shrink-0 pt-0.5">{action}</div> : null}
    </div>
  );
}

function Tally({ label, value, onSelect }: { label: string; value: number; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex flex-1 items-baseline gap-1.5 rounded-2xl bg-surface px-3.5 py-2.5 text-left transition-colors hover:bg-secondary"
    >
      <span className="text-[1.05rem] font-bold tabular-nums">{value}</span>
      <span className="text-[0.78rem] text-muted-foreground">{label}</span>
    </button>
  );
}

/** A face, preferring the picture somebody is actually wearing. */
function Face({ handle, size }: { handle: string; size: number }) {
  const who = personaFor(handle);
  return who ? <AccountAvatar account={who} size={size} /> : <Avatar seed={handle} size={size} />;
}

/**
 * One swap, already written.
 *
 * Both piles on screen with the names under them, because the question a
 * collector is answering is not "do I like this person" but "is this fair".
 */
function MatchCard({
  match,
  sent,
  onOffer,
  index,
}: {
  match: Match;
  sent: boolean;
  onOffer: () => void;
  index: number;
}) {
  const give = match.theyWant.slice(0, 2);
  const take = match.youWant.slice(0, 2);

  return (
    <StaggerItem as="li" index={index} className="flex flex-col gap-3 rounded-[1.4rem] bg-surface p-3.5">
      <div className="flex items-center gap-3">
        <Link href={`/u/${match.handle}`} className="shrink-0">
          <Face handle={match.handle} size={40} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/u/${match.handle}`}
            className="block truncate text-[0.92rem] leading-tight font-semibold hover:underline"
          >
            {match.name}
          </Link>
          <p className="truncate text-[0.72rem] text-muted-foreground tabular-nums">
            Wants {match.theyWant.length} of yours · holds {match.youWant.length} you want
          </p>
        </div>
        <Link
          href={`/u/${match.handle}`}
          aria-label={`${match.name}'s showcase`}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary transition-colors hover:bg-accent"
        >
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl bg-background/50 p-2.5">
        <Pile label="You give" items={give} />
        <ArrowLeftRight className="size-4 shrink-0 text-muted-foreground" />
        <Pile label="You get" items={take} align="end" />
      </div>

      <Button variant={sent ? 'secondary' : 'brand'} size="xl" className="w-full" disabled={sent} onClick={onOffer}>
        {sent ? (
          <>
            <Check className="size-4" />
            Proposed
          </>
        ) : (
          <>
            <ArrowLeftRight className="size-4" />
            Propose this swap
          </>
        )}
      </Button>
    </StaggerItem>
  );
}

function Pile({
  label,
  items,
  align = 'start',
}: {
  label: string;
  items: { id: string; thumb: string; shortName: string }[];
  align?: 'start' | 'end';
}) {
  return (
    <div className={cn('min-w-0', align === 'end' && 'text-right')}>
      <p className="text-[0.62rem] text-muted-foreground">{label}</p>
      <div className={cn('mt-1 flex gap-1', align === 'end' ? 'justify-end' : 'justify-start')}>
        {items.map((item) => (
          <span key={item.id} className="relative size-11 shrink-0 overflow-hidden rounded-lg">
            <Image src={item.thumb} alt={item.shortName} fill sizes="44px" className="object-cover" />
          </span>
        ))}
      </div>
    </div>
  );
}

const ICON: Record<Move['kind'], typeof ShoppingBag> = {
  bought: ShoppingBag,
  listed: Tag,
  opened: PackageOpen,
  finished: Trophy,
  wants: Heart,
};

/**
 * One thing somebody did, and the thing you can do about it.
 *
 * A feed row that only reports is a feed row nobody comes back to. They listed
 * it, so the row buys it; they want it, so the row offers it; they finished a
 * set, so the row opens the set.
 */
function MoveRow({ move }: { move: Move }) {
  const Icon = ICON[move.kind];
  const href = move.item
    ? `/collectible/${encodeURIComponent(move.item.id)}`
    : move.collection
      ? `/collection/${move.collection.slug}`
      : '/community';
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-4 transition-colors hover:bg-secondary"
      >
        <span className="relative shrink-0">
          <Face handle={move.handle} size={38} />
          <span className="absolute -right-1 -bottom-1 grid size-[1.1rem] place-items-center rounded-full bg-secondary ring-2 ring-surface">
            <Icon className="size-2.5" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.86rem] leading-tight">
            <span className="font-semibold">{move.name}</span>{' '}
            <span className="text-muted-foreground">{sentence(move)}</span>
          </span>
          <span className="mt-0.5 block text-[0.7rem] text-muted-foreground tabular-nums">
            {when(move.ago)}
            {move.price ? ` · ${formatUsd(usd(move.price))}` : ''}
          </span>
        </span>
      </Link>
    </li>
  );
}

function SuggestionRow({ match, following, onToggle }: { match: Match; following: boolean; onToggle: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-2.5">
      <Link href={`/u/${match.handle}`} className="shrink-0">
        <Face handle={match.handle} size={40} />
      </Link>
      <Link href={`/u/${match.handle}`} className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] leading-tight font-semibold">{match.name}</span>
        <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
          {match.youWant.length ? `Holds ${match.youWant.length} you want` : `Wants ${match.theyWant.length} of yours`}
        </span>
      </Link>
      {/* The thumbnails are the argument. A row that says "holds 4 you want"
          and shows none of them is asking for trust it has not earned. */}
      <span className="flex shrink-0 -space-x-2.5">
        {(match.youWant.length ? match.youWant : match.theyWant).slice(0, 3).map((item) => (
          <Thumb
            key={item.id}
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="32px"
            className="size-8 ring-2 ring-surface"
          />
        ))}
      </span>
      <Button
        variant={following ? 'secondary' : 'brand'}
        size="sm"
        className="h-9 shrink-0 rounded-full px-3"
        onClick={onToggle}
      >
        {following ? (
          <>
            <Check className="size-3.5" />
            Following
          </>
        ) : (
          <>
            <Plus className="size-3.5" />
            Follow
          </>
        )}
      </Button>
    </li>
  );
}
