'use client';

import Link from '@/link';
import { MessageSquarePlus } from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { EcosystemTag } from '@/components/chat/ecosystem-tag';
import { Thumb } from '@/components/collectible/thumb';
import { getCollectible } from '@/lib/data/collections';
import { preview, previewText } from '@/lib/chat';
import { timeAgo } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useThreads } from '@/lib/use-chat';
import { cn } from '@/lib/utils';

/**
 * Who you are mid-conversation with.
 *
 * At the top of Community, because talking to somebody is what happens before
 * all the rest of it — the swap, the offer, the card changing hands — and the
 * app could do every one of those and not the thing that starts them.
 *
 * Each row is a person, which wallet they are in, and the last thing either
 * of you said. A card in the thread shows as a card: a list that renders
 * somebody holding up a Counterfeit Rare as "Sent a card" has thrown away the
 * only part worth seeing from here.
 */
export function Conversations() {
  const threads = useThreads();
  const read = useApp((s) => s.readChats);

  if (!threads.length) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
          <MessageSquarePlus className="size-4" />
        </span>
        <p className="min-w-0 flex-1 text-[0.8rem] leading-snug text-pretty text-muted-foreground">
          Nobody has written to you yet. Tap New and pick somebody. They do not have to be on Yours for it to arrive.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {threads.map((thread) => {
        const last = preview(thread);
        const unread = last?.from !== 'me' && !read.includes(thread.handle);
        const card = last?.collectibleId ? getCollectible(last.collectibleId) : undefined;

        return (
          <li key={thread.handle}>
            <Link
              href={`/chat/${thread.handle}`}
              className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 transition-colors hover:bg-secondary"
            >
              <Avatar seed={thread.handle} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[0.92rem] leading-tight font-semibold">{thread.name}</span>
                  <EcosystemTag handle={thread.handle} />
                </span>
                <span
                  className={cn(
                    'mt-0.5 block truncate text-[0.76rem]',
                    unread ? 'font-semibold text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {last?.from === 'me' ? 'You: ' : ''}
                  {previewText(last)}
                </span>
              </span>

              {card ? (
                <Thumb
                  src={card.thumb}
                  width={card.width}
                  height={card.height}
                  sizes="36px"
                  radius="rounded-lg"
                  className="size-9 shrink-0 bg-background"
                />
              ) : null}

              <span className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="text-[0.68rem] text-muted-foreground tabular-nums">
                  {last ? timeAgo(last.at) : ''}
                </span>
                {unread ? <span className="size-2 rounded-full bg-brand" /> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
