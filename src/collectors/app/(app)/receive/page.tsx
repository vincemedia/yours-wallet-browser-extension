'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import Link from '@/link';
import { ArrowUpRight, Check, Copy, Link as LinkIcon, Share2 } from 'lucide-react';
import { DeckSheet } from '@/components/accounts/deck-sheet';
import { QrCode } from '@/components/qr-code';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { shortAddress } from '@/lib/format';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Receiving.
 *
 * One address for both coins and collectibles, because on 1Sat they are the
 * same address and pretending otherwise would be inventing a distinction the
 * chain does not make. That address is in the code, which is what a sender
 * scans; what is written out underneath is the handle and the identity key,
 * because those are what somebody asks you for.
 *
 * Both are shortened from the middle. A key cut off at the end looks like a
 * key — you cannot tell it is truncated — and the last characters are the half
 * anybody checks a paste against.
 */
type Copied = 'handle' | 'key' | 'showcase';

const LABELS: Record<Copied, string> = {
  handle: 'Handle',
  key: 'Identity key',
  showcase: 'Showcase link',
};

export default function ReceivePage() {
  const account = useAccount();
  const [copied, setCopied] = useState<Copied | null>(null);
  const [switching, setSwitching] = useState(false);

  const showcase = `${typeof window === 'undefined' ? 'https://yours.org' : window.location.origin}/u/${account.handle.split('@')[0]}`;

  async function copy(value: string, which: Copied) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      toast.success(`${LABELS[which]} copied`);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      toast.error('Could not copy');
    }
  }

  return (
    <Screen back="/coins" title="Receive" eyebrow={`Into ${account.name}`}>
      <div className="flex flex-col items-center gap-5 px-4 pt-4">
        <div className="rounded-[1.8rem] bg-white p-5">
          <QrCode value={'Yours demo only - no payments'} className="w-56" />
        </div>

        <div className="w-full overflow-hidden rounded-[1.4rem] bg-surface">
          <button
            type="button"
            onClick={() => copy(account.handle, 'handle')}
            className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[0.68rem] text-muted-foreground">Handle</span>
              <span className="block truncate text-[0.98rem] font-semibold">{account.handle}</span>
            </span>
            <CopyMark active={copied === 'handle'} />
          </button>
          <button
            type="button"
            onClick={() => copy(account.identityKey, 'key')}
            className="flex w-full items-center gap-3 border-t border-border p-3.5 text-left transition-colors hover:bg-secondary"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[0.68rem] text-muted-foreground">Identity key · who signs for this deck</span>
              <span className="block truncate font-mono text-[0.8rem]">
                {shortAddress(account.identityKey, 10, 10)}
              </span>
            </span>
            <CopyMark active={copied === 'key'} />
          </button>
        </div>

        {/* The link leads. A handle tells somebody where to send a thing;
            the showcase shows them what they would be sending it to, which is
            the one of the two worth putting in front of a stranger. */}
        <div className="flex w-full flex-col gap-2">
          <Button variant="brand" size="xl" className="w-full" onClick={() => copy(showcase, 'showcase')}>
            {copied === 'showcase' ? <Check className="size-4" /> : <LinkIcon className="size-4" />}
            Copy showcase link
          </Button>
          <Button
            variant="secondary"
            size="xl"
            className="w-full"
            onClick={async () => {
              if (navigator.share) {
                try {
                  await navigator.share({ title: 'My Yours handle', text: account.handle });
                  return;
                } catch {
                  /* dismissed */
                }
              }
              void copy(account.handle, 'handle');
            }}
          >
            <Share2 className="size-4" />
            Share handle
          </Button>
          {/* Copying a link you have never looked at is a small act of faith.
              One tap to see the page you are about to send somebody. */}
          <Link
            href={`/u/${account.handle.split('@')[0]}`}
            className="mx-auto flex items-center gap-1 py-1 text-[0.78rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            View showcase
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {/* The sentence names the deck and then tells you to go and change
            it somewhere else, which is the one moment being in the wrong
            deck actually costs something: an address is a thing you give
            away and cannot take back. So the words are the switch. */}
        <p className="max-w-[22rem] text-center text-[0.76rem] text-balance text-muted-foreground">
          Anything sent here lands in {account.name}.{' '}
          <button
            type="button"
            onClick={() => setSwitching(true)}
            className="font-semibold text-foreground underline underline-offset-2 transition-colors hover:text-brand-ink"
          >
            Switch decks
          </button>{' '}
          to receive into a different one.
        </p>
      </div>

      <DeckSheet
        open={switching}
        onOpenChange={setSwitching}
        description="The code and the address follow the one you pick"
      />
    </Screen>
  );
}

function CopyMark({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors',
        active ? 'bg-brand text-primary-foreground' : 'bg-background text-muted-foreground',
      )}
    >
      {active ? <Check className="size-4" /> : <Copy className="size-4" />}
    </span>
  );
}
