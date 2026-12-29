'use client';

import { useState } from 'react';
import { useRouter } from '@/navigation';
import { toast } from 'sonner';
import { AtSign, KeyRound, QrCode } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { accounts, addressFor, deckName, deckSeed, handleFor } from '@/lib/data/accounts';
import { shortAddress } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * Making a deck.
 *
 * One decision — what it is called — because everything else about a deck
 * follows from its key, and asking somebody to choose an address is asking
 * them to choose a number. The handle and the address are shown as they are
 * derived rather than after the fact: those two are what a collector hands to
 * somebody else, and watching them change as the name does is the clearest
 * possible statement of where they came from.
 *
 * The figures are the real ones. A made deck is seeded on its place in the
 * list rather than on the clock exactly so the address on this sheet is the
 * address the deck is made with.
 */
export function NewDeckSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const addDeck = useApp((s) => s.addDeck);
  const setAccount = useApp((s) => s.setAccount);
  const madeDecks = useApp((s) => s.madeDecks);
  const [name, setName] = useState('');

  const clean = deckName(name);
  const handle = handleFor(clean || 'deck', [
    ...accounts.map((a) => a.handle.split('@')[0]),
    ...madeDecks.map((d) => d.handle),
  ]);
  const address = addressFor(deckSeed(clean, madeDecks.length));

  function submit() {
    if (!clean) return;
    const id = addDeck(clean);
    setAccount(id);
    setName('');
    onOpenChange(false);
    toast.success(`${clean} is yours`, {
      description: 'Write its twelve words down before you put anything in it.',
      action: {
        label: 'Back it up',
        onClick: () => router.push('/settings/backups'),
      },
    });
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="New deck"
      description="A wallet of its own: its own address, its own coins, its own cards."
      autoFocus
    >
      <label className="flex flex-col gap-2">
        <span className="text-[0.78rem] font-medium text-muted-foreground">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Grails, trade binder, the hunt…"
          maxLength={32}
          autoCapitalize="words"
          autoComplete="off"
          className="h-13 w-full rounded-2xl bg-surface px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </label>

      <div className="overflow-hidden rounded-2xl bg-surface">
        <Derived
          icon={AtSign}
          label="Handle"
          value={clean ? `${handle}@yours.org` : 'yourname@yours.org'}
          dim={!clean}
        />
        <Derived icon={QrCode} label="Receives at" value={shortAddress(address)} dim={!clean} />
      </div>

      <p className="flex items-start gap-2.5 px-1 text-[0.76rem] leading-snug text-pretty text-muted-foreground">
        <KeyRound className="mt-px size-3.5 shrink-0" />
        Both come out of the deck&apos;s own key. It gets twelve words of its own, waiting in Keys and backup.
      </p>

      <Button variant="brand" size="xl" className="mt-1 w-full" disabled={!clean} onClick={submit}>
        Make the deck
      </Button>
    </BottomSheet>
  );
}

function Derived({
  icon: Icon,
  label,
  value,
  dim,
}: {
  icon: typeof AtSign;
  label: string;
  value: string;
  dim: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background">
        <Icon className="size-3.5" />
      </span>
      <span className="text-[0.78rem] text-muted-foreground">{label}</span>
      <span
        className={cn(
          'ml-auto min-w-0 overflow-hidden font-mono text-[0.78rem] text-ellipsis whitespace-nowrap',
          dim ? 'text-muted-foreground/50' : 'text-foreground',
        )}
      >
        {value}
      </span>
    </div>
  );
}
