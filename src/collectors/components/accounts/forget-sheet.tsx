'use client';
import { useScreenTimeout } from '@/lib/use-screen-timeout';

import { useState } from 'react';
import { useRouter } from '@/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Archive, KeyRound } from 'lucide-react';
import { DeckCard } from '@/components/accounts/deck-card';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { formatCompact, formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import { useApp } from '@/lib/stores/app-store';
import type { LiveAccount } from '@/lib/use-account';

/**
 * Putting a deck away.
 *
 * Not a delete, and the sheet says so twice: the keys are still the keys, this
 * wallet has simply stopped watching that address. That distinction is the
 * whole reason the gesture is safe to offer — a wallet that can destroy your
 * property from a settings screen is not one anybody should trust.
 *
 * The deck is drawn exactly as it is drawn on Decks, because what you are
 * about to lose sight of is a thing you recognise, not a line of text with its
 * name in it. On confirm it tips and drops off the bottom of the sheet.
 */
export function ForgetSheet({
  account,
  open,
  onOpenChange,
}: {
  account: LiveAccount;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const later = useScreenTimeout();
  const router = useRouter();
  const forgetDeck = useApp((s) => s.forgetDeck);
  const rememberDeck = useApp((s) => s.rememberDeck);
  const [going, setGoing] = useState(false);

  const owns = [...account.ownedIds];
  const held = valueOfIds(owns);

  function forget() {
    setGoing(true);
    later(() => {
      forgetDeck(account.id);
      onOpenChange(false);
      setGoing(false);
      toast.success(`${account.name} put away`, {
        description: 'The other demo decks are unchanged.',
        action: { label: 'Undo', onClick: () => rememberDeck(account.id) },
      });
      router.push('/decks');
    }, 900);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        if (going) return;
        onOpenChange(next);
      }}
      title={`Forget ${account.name}?`}
      description="It comes off your decks. Everything in it stays on the chain."
    >
      <div className="flex flex-col gap-4">
        <div className="relative h-[11rem] overflow-hidden">
          <AnimatePresence>
            {!going ? (
              <motion.div
                key="deck"
                className="pointer-events-none absolute inset-x-0 top-0"
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 140, rotate: 7, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
              >
                <DeckCard account={account} active={false} onSelect={() => {}} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-[1.4rem] bg-surface px-4 py-3">
          <Stat label="Collectibles" value={formatCompact(owns.length)} />
          <Stat label="Held" value={formatUsd(held.usd)} />
          <Stat label="Keys" value="Kept" />
        </dl>

        <p className="flex items-start gap-2.5 rounded-2xl bg-surface px-3.5 py-3 text-[0.78rem] leading-snug text-pretty text-muted-foreground">
          <KeyRound className="mt-0.5 size-4 shrink-0" />
          This hides the deck in this Demo session. Choose Undo to bring it back.
        </p>

        <div className="flex gap-2">
          <Button variant="secondary" size="xl" className="flex-1" disabled={going} onClick={() => onOpenChange(false)}>
            Keep it
          </Button>
          <Button
            size="xl"
            className="flex-1 bg-destructive text-white hover:brightness-110"
            disabled={going}
            onClick={forget}
          >
            <Archive className="size-4" />
            Forget it
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[0.62rem] tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="truncate text-[0.92rem] font-bold tabular-nums">{value}</dd>
    </div>
  );
}
