'use client';

import { useState } from 'react';
import Link from '@/link';
import { toast } from 'sonner';
import { Banknote, Gift, MessageCircle, Smile } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Four things you can do to somebody from their showcase.
 *
 * A showcase was a page you could read and leave. Everything on it says this
 * person collects, which is an invitation, and the only thing you could do
 * about it was open your own wallet and go looking for their handle.
 *
 * Two of these are transactions and go to the screen that does them, with the
 * recipient already filled in. Two are not: a reaction, which costs nothing
 * and lands in that person's inbox, and the conversation, which is the thing
 * collectors actually open before they send anything at all.
 *
 * The message used to be a one-line note into an inbox, written here. Now that
 * threads exist it goes to the thread: a line you cannot see a reply to is a
 * worse version of the same gesture, and two places to write to one person is
 * how you end up unable to find what you said.
 *
 * Icons with tooltips rather than four labelled buttons. The row sits directly
 * under three numbers and a name; four more words there would be a paragraph
 * of controls under a paragraph of facts.
 */

/** The six. Deliberately short: a picker is a thing you tap, not read. */
const REACTIONS = ['🔥', '👏', '🤝', '😮', '💚', '🫡'];

export function ShowcaseActions({
  handle,
  name,
  className,
}: {
  /** Bare, no domain. */
  handle: string;
  name: string;
  className?: string;
}) {
  const me = useAccount();
  const greet = useApp((s) => s.greet);
  const [reacting, setReacting] = useState(false);

  const from = me.handle.split('@')[0];

  function react(emoji: string) {
    greet({ from, to: handle, kind: 'emoji', body: emoji });
    toast.success(`Sent ${emoji} to ${name}`, {
      description: 'It is in their inbox.',
    });
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn('flex items-center justify-center gap-2', className)}>
        <Action label={`Send ${name} cash`} href={`/send?to=${handle}`}>
          <Banknote className="size-[1.15rem]" />
        </Action>
        <Action label={`Send ${name} a collectible`} href={`/send?mode=item&to=${handle}`}>
          <Gift className="size-[1.15rem]" />
        </Action>
        <Action label="React" onSelect={() => setReacting(true)}>
          <Smile className="size-[1.15rem]" />
        </Action>
        <Action label={`Message ${name}`} href={`/chat/${handle}`}>
          <MessageCircle className="size-[1.15rem]" />
        </Action>
      </div>

      <BottomSheet
        open={reacting}
        onOpenChange={setReacting}
        title={`React to ${name}`}
        description="Lands in their inbox. Costs nothing."
      >
        <div className="grid grid-cols-3 gap-2.5 px-4 pb-6">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                react(emoji);
                setReacting(false);
              }}
              className="grid h-[4.5rem] place-items-center rounded-2xl bg-surface text-[2rem] transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] hover:scale-[1.04] hover:bg-secondary active:scale-95"
            >
              {emoji}
            </button>
          ))}
        </div>
      </BottomSheet>
    </TooltipProvider>
  );
}

function Action({
  label,
  href,
  onSelect,
  children,
}: {
  label: string;
  href?: string;
  onSelect?: () => void;
  children: React.ReactNode;
}) {
  const className =
    'grid size-11 place-items-center rounded-full bg-[var(--tint-surface)] text-[var(--tint-foreground)] ring-1 ring-[var(--tint-border)] transition-[transform,background-color] duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] hover:bg-[var(--tint-raised)] active:scale-95';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {href ? (
          <Link href={href} aria-label={label} className={className}>
            {children}
          </Link>
        ) : (
          <button type="button" aria-label={label} onClick={onSelect} className={className}>
            {children}
          </button>
        )}
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}
