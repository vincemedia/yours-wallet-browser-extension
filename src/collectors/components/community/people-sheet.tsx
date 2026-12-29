'use client';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { ArrowUpRight, Check, KeyRound, MessageSquare, Plus } from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { traders } from '@/lib/data/market';
import { paymailFor, personaFor } from '@/lib/data/personas';
import { shortAddress } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useFollowPerson } from '@/lib/use-follow-person';
import { useAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Finding one person.
 *
 * The rest of the Community tab is about people the app thinks you should
 * meet. This is for the case where you already know who you are looking for —
 * somebody read you a handle, or you have their key — and every ranking in the
 * world is in the way.
 *
 * Doubles as the list behind "Following" and "Followers", because a list of
 * people and a search through people want exactly the same row, and two
 * components that draw the same row drift apart by the third change.
 */
export function PeopleSheet({
  open,
  onOpenChange,
  /** Fixed set of handles, for the Following and Followers lists. */
  only,
  title = 'Find a collector',
  /**
   * What tapping somebody is for. "follow" is the directory; "message" is the
   * same search pointed at a thread, because picking a person out of a list is
   * the identical problem either way and a second search field that looked
   * almost like this one is how the header ended up with two magnifiers.
   */
  mode = 'follow',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  only?: string[];
  title?: string;
  mode?: 'follow' | 'message';
}) {
  const account = useAccount();
  const following = useApp((s) => s.followedPeople);
  const { toggle: toggleFollow } = useFollowPerson();
  const wanted = useApp((s) => s.wanted)[account.id];
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const wantedIds = new Set(wanted ?? []);

  const href = (handle: string) => (mode === 'message' ? `/chat/${handle}` : `/u/${handle}`);

  const pool = only ? traders.filter((t) => only.includes(t.handle)) : traders;
  const people = pool
    .map((t) => {
      const who = personaFor(t.handle);
      return {
        ...t,
        who,
        paymail: paymailFor(t.handle, t.name),
        // The one line that makes a stranger worth a tap.
        offering: (who?.owns ?? [])
          .filter((id) => wantedIds.has(id))
          .map(getCollectible)
          .filter(Boolean) as Collectible[],
      };
    })
    .filter(
      (t) =>
        !needle ||
        t.name.toLowerCase().includes(needle) ||
        t.handle.toLowerCase().includes(needle) ||
        (t.paymail ?? '').toLowerCase().includes(needle) ||
        (t.who?.identityKey ?? '').toLowerCase().includes(needle),
    );

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        only ? `${pool.length} ${pool.length === 1 ? 'person' : 'people'}` : 'A name, a handle, or an identity key.'
      }
      className="h-[86dvh]"
      autoFocus={!only}
    >
      {only ? null : <SearchField value={query} onChange={setQuery} placeholder="Search or paste a key" />}

      {people.length ? (
        <ul className="flex flex-col gap-1.5">
          {people.map((t) => {
            const follows = following.includes(t.handle);
            return (
              <li key={t.handle} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-2.5">
                <Link href={href(t.handle)} onClick={() => onOpenChange(false)} className="shrink-0">
                  {t.who ? <AccountAvatar account={t.who} size={42} /> : <Avatar seed={t.handle} size={42} />}
                </Link>
                <Link href={href(t.handle)} onClick={() => onOpenChange(false)} className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9rem] leading-tight font-semibold">{t.name}</span>
                  <span
                    className={cn(
                      'block truncate text-[0.72rem] text-muted-foreground',
                      !t.paymail && 'font-mono text-[0.7rem]',
                    )}
                  >
                    {t.offering.length
                      ? `Holds ${t.offering.length} you want`
                      : (t.paymail ?? (t.who ? shortAddress(t.who.identityKey, 8, 8) : `@${t.handle}`))}
                  </span>
                </Link>
                {t.offering.length ? (
                  <span className="flex shrink-0 -space-x-2.5">
                    {t.offering.slice(0, 3).map((item) => (
                      <span key={item.id} className="relative size-8 overflow-hidden rounded-lg ring-2 ring-surface">
                        <Image src={item.thumb} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                    ))}
                  </span>
                ) : null}
                {mode === 'message' ? (
                  <Button asChild variant="secondary" size="sm" className="h-9 shrink-0 rounded-full px-3">
                    <Link href={`/chat/${t.handle}`} onClick={() => onOpenChange(false)}>
                      <MessageSquare className="size-3.5" />
                      Message
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant={follows ? 'secondary' : 'brand'}
                    size="sm"
                    className="h-9 shrink-0 rounded-full px-3"
                    onClick={() => toggleFollow(t.handle)}
                  >
                    {follows ? (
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
                )}
              </li>
            );
          })}
        </ul>
      ) : only ? (
        <p className="px-1 pt-8 text-center text-[0.85rem] text-pretty text-muted-foreground">
          {title === 'Your followers'
            ? 'Nobody is following this deck yet. A showcase is the thing people follow, so send yours to somebody.'
            : 'You are not following anybody. The suggestions on the Community tab are ranked by how well their deck fits yours.'}
        </p>
      ) : (
        <div className="flex flex-col items-center gap-2 px-1 pt-8 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-secondary">
            <KeyRound className="size-4 text-muted-foreground" />
          </span>
          <p className="text-[0.85rem] text-pretty text-muted-foreground">
            Nobody here matches “{query}”. Handles are short, so try the number on its own.
          </p>
        </div>
      )}

      {only ? (
        <Link
          href="/community"
          onClick={() => onOpenChange(false)}
          className="mx-auto flex items-center gap-1 py-1 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          Find more collectors
          <ArrowUpRight className="size-3.5" />
        </Link>
      ) : null}
    </BottomSheet>
  );
}
