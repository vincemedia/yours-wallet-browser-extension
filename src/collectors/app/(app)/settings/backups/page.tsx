'use client';

import { useState } from 'react';
import Link from '@/link';
import { toast } from 'sonner';
import { Check, Copy, Eye, EyeOff, Layers, Printer, ShieldCheck, TriangleAlert } from 'lucide-react';
import { PrintSeedSheet } from '@/components/settings/print-seed-sheet';
import { PrintSlicesSheet } from '@/components/settings/print-slices-sheet';
import { Screen } from '@/components/shell/screen';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { slicesFor } from '@/lib/key-slices';
import { phraseFor } from '@/lib/seed-phrase';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Keys.
 *
 * Covered rather than hidden: the words are on screen behind a blur you have to
 * deliberately lift, which is honest about the fact that they exist without
 * putting them in a screenshot the moment anyone opens settings.
 *
 * The phrase is generated per account and is not a real key — this is a
 * prototype and nothing here controls money.
 */

export default function BackupsPage() {
  const account = useAccount();
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [slicing, setSlicing] = useState(false);
  const [tookSlice, setTookSlice] = useState<number | null>(null);
  /**
   * The pause before the words.
   *
   * Everything else in this app is reversible — a listing comes down, a trade
   * is declined, a folder is deleted. Twelve words read over somebody's
   * shoulder are not, and the one gesture that cannot be taken back should not
   * be the one gesture with no gap in front of it. Once per visit: a
   * confirmation you have to clear every time you glance at the screen is a
   * confirmation nobody reads.
   */
  const [asking, setAsking] = useState(false);
  const [warned, setWarned] = useState(false);

  function reveal() {
    if (warned) {
      setShown(true);
      return;
    }
    setAsking(true);
  }

  // The same twelve the restore screen will take back, out of the one module
  // that knows how a phrase is made.
  const phrase = phraseFor(account.id);
  // Derived from the deck, never stored, so a reprint in June matches the one
  // from March. Any two of the three rebuild exactly the phrase above.
  const slices = slicesFor(account.id);

  return (
    <Screen back="/settings" title="Keys and backup" eyebrow={account.name}>
      <div className="flex flex-col gap-5 px-4 pt-2">
        <div className="flex items-start gap-3 rounded-2xl bg-warning/12 p-3.5 text-warning">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
          <p className="text-[0.8rem] leading-snug text-pretty">
            These sample words and printouts cannot restore a wallet. Leave Demo to back up your own deck. Never enter a
            real recovery phrase here.
          </p>
        </div>

        <section className="relative overflow-hidden rounded-[1.5rem] bg-surface p-4">
          <div
            className={cn(
              'grid grid-cols-3 gap-2 transition-[filter] duration-[var(--dur-base)]',
              !shown && 'blur-[7px] select-none',
            )}
            aria-hidden={!shown}
          >
            {phrase.map((word, i) => (
              <span key={`${word}-${i}`} className="flex items-baseline gap-1.5 rounded-xl bg-background px-2.5 py-2">
                <span className="text-[0.62rem] text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="text-[0.85rem] font-semibold">{word}</span>
              </span>
            ))}
          </div>

          {!shown ? (
            <button
              type="button"
              onClick={reveal}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface/40"
            >
              <Eye className="size-5" />
              <span className="text-[0.88rem] font-semibold">Tap to reveal</span>
              <span className="text-[0.72rem] text-muted-foreground">Make sure nobody is looking</span>
            </button>
          ) : null}
        </section>

        <div className="flex gap-2">
          <Button variant="secondary" size="xl" className="flex-1" onClick={() => (shown ? setShown(false) : reveal())}>
            {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            {shown ? 'Hide' : 'Reveal'}
          </Button>
          <Button
            variant="brand"
            size="xl"
            className="flex-1"
            disabled={!shown}
            onClick={async () => {
              await navigator.clipboard.writeText(phrase.join(' '));
              setCopied(true);
              toast.success('Copied', { description: 'Paste it somewhere safe, then clear it.' });
              window.setTimeout(() => setCopied(false), 1800);
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            Copy
          </Button>
        </div>

        {/* Paper is the advice everybody gives and nobody takes, because the
            artefact is a sheet with a list on it. This audience sleeves and
            files cards, so the backup is a card. */}
        <Button variant="secondary" size="xl" className="w-full" onClick={() => (shown ? setPrinting(true) : reveal())}>
          <Printer className="size-4" />
          Print it as a card
        </Button>

        {/* --------------------------------------------------- key slices */}
        <section className="flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex items-start gap-3">
            <Layers className="mt-0.5 size-5 shrink-0 text-brand-ink" />
            <div className="flex flex-col gap-1">
              <h2 className="text-[0.95rem] leading-tight font-bold">Key slices</h2>
              <p className="text-[0.8rem] leading-snug text-pretty text-muted-foreground">
                One card is a single point of failure twice over: lose it and the deck is gone, let somebody read it and
                the deck is theirs. These three break that. Any <strong className="text-foreground">two</strong> rebuild
                the twelve words; any one on its own says nothing at all.
              </p>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {slices.map((slice, i) => (
              <li key={slice.x} className="flex items-center gap-2.5 rounded-2xl bg-surface p-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background text-[0.7rem] font-bold tabular-nums">
                  {slice.x}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.64rem] tracking-wide text-muted-foreground uppercase">
                    Slice {slice.x} of {slice.total}
                  </span>
                  <span
                    className={cn(
                      // Wrapped rather than cut off: the dashes are break
                      // points, so it folds between groups of four, and a
                      // code somebody wants to copy out by hand is a code
                      // they have to be able to finish reading.
                      'block font-mono text-[0.72rem] break-words transition-[filter] duration-[var(--dur-base)]',
                      !shown && 'blur-[5px] select-none',
                    )}
                    aria-hidden={!shown}
                  >
                    {slice.text}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Copy slice ${slice.x}`}
                  disabled={!shown}
                  onClick={async () => {
                    await navigator.clipboard.writeText(slice.text);
                    setTookSlice(i);
                    toast.success(`Slice ${slice.x} copied`, {
                      description: 'On its own it opens nothing.',
                    });
                    window.setTimeout(() => setTookSlice((at) => (at === i ? null : at)), 1800);
                  }}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary disabled:opacity-40"
                >
                  {tookSlice === i ? <Check className="size-4" /> : <Copy className="size-4" />}
                </button>
              </li>
            ))}
          </ul>

          <Button
            variant="secondary"
            size="xl"
            className="w-full"
            onClick={() => (shown ? setSlicing(true) : reveal())}
          >
            <Printer className="size-4" />
            Print three slice cards
          </Button>
        </section>

        <div className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand-ink" />
          <p className="text-[0.8rem] leading-snug text-pretty text-muted-foreground">
            Each deck has its own phrase. Backing up {account.name} does not back up the others, and these twelve words
            bring this one back on any phone from{' '}
            <Link href="/restore" className="font-semibold underline underline-offset-2">
              Restore a deck
            </Link>
            .
          </p>
        </div>
      </div>

      <BottomSheet
        open={asking}
        onOpenChange={setAsking}
        title="About to show twelve words"
        description={`The whole of ${account.name}, in plain text.`}
      >
        <ul className="flex flex-col gap-2.5">
          <Point>
            Anyone who reads them owns this account: the balance and every collectible in it. There is no undoing that.
          </Point>
          <Point>
            Screenshots end up in photo backups, and photo backups end up in the cloud. Write them down on paper.
          </Point>
          <Point>Look behind you.</Point>
        </ul>

        <Button
          variant="brand"
          size="xl"
          className="mt-1 w-full"
          onClick={() => {
            setWarned(true);
            setShown(true);
            setAsking(false);
          }}
        >
          Got it
        </Button>
      </BottomSheet>
      <PrintSeedSheet
        open={printing}
        onOpenChange={setPrinting}
        words={phrase}
        deck={account.name}
        handle={account.handle}
        revealed={shown}
      />
      <PrintSlicesSheet
        open={slicing}
        onOpenChange={setSlicing}
        slices={slices}
        deck={account.name}
        handle={account.handle}
        revealed={shown}
      />
    </Screen>
  );
}

function Point({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-surface p-3.5">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
      <p className="text-[0.82rem] leading-snug text-pretty">{children}</p>
    </li>
  );
}
