'use client';

import { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { SearchField } from '@/components/shell/search-field';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { traders } from '@/lib/data/market';
import { paymailFor, personaFor } from '@/lib/data/personas';
import { shortAddress } from '@/lib/format';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Finding somebody to send to.
 *
 * The row of faces above this is for the eight people you send to most; this
 * is for everybody else, and for the case the row cannot serve at all — a
 * handle somebody read out, or a key pasted from somewhere.
 *
 * So the search matches on all three things a person can be identified by
 * here, and anything that looks like a key or a paymail and matches nobody is
 * offered as itself rather than as "no results". A wallet that cannot send to
 * an address it does not recognise is not a wallet.
 *
 * Your own decks come first, because the commonest send in a wallet with three
 * of them is between two of them, and the alternative was typing your own
 * handle at yourself. For a collectible there is a quicker way — the card's own
 * "Move to another deck" — but cash has nowhere else to go.
 */

/** 02/03 and sixty-four hex, or something@something. */
const KEY = /^0[23][0-9a-f]{64}$/i;
const PAYMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RecipientSheet({
  open,
  onOpenChange,
  chosen,
  chosenDeck,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whoever is picked, by display name. */
  chosen?: string | null;
  chosenDeck?: string;
  onChoose: (who: string, deckId?: string) => void;
}) {
  const [query, setQuery] = useState('');
  const active = useAccount();
  const decks = useLiveAccounts();

  const needle = query.trim().toLowerCase();
  const mine = decks.filter(
    (d) =>
      d.id !== active.id &&
      (!needle ||
        d.name.toLowerCase().includes(needle) ||
        d.handle.toLowerCase().includes(needle) ||
        d.identityKey.toLowerCase().includes(needle)),
  );
  const people = traders
    .map((t) => ({
      ...t,
      who: personaFor(t.handle),
      paymail: paymailFor(t.handle, t.name),
    }))
    .filter(
      (t) =>
        !needle ||
        t.name.toLowerCase().includes(needle) ||
        t.handle.toLowerCase().includes(needle) ||
        (t.paymail ?? '').toLowerCase().includes(needle) ||
        (t.who?.identityKey ?? '').toLowerCase().includes(needle),
    );

  const raw = query.trim();
  const unknown =
    Boolean(raw) &&
    !people.length &&
    !mine.length &&
    ![active.handle.toLowerCase(), active.identityKey.toLowerCase()].includes(needle) &&
    (KEY.test(raw) || PAYMAIL.test(raw));

  function pick(who: string, deckId?: string) {
    onChoose(who, deckId);
    onOpenChange(false);
    window.setTimeout(() => setQuery(''), 240);
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Send to"
      description="A name, a handle, or an identity key."
      className="h-[86dvh]"
      autoFocus
    >
      <SearchField value={query} onChange={setQuery} placeholder="Search or paste a key" />

      {unknown ? (
        <button
          type="button"
          onClick={() => pick(raw)}
          className="flex items-center gap-3 rounded-2xl bg-accent p-2.5 pr-4 text-left ring-2 ring-[var(--brand-mint)] ring-inset"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-primary-foreground">
            <KeyRound className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.92rem] leading-tight font-semibold">
              Send to this {KEY.test(raw) ? 'key' : 'handle'}
            </span>
            <span className="block truncate font-mono text-[0.72rem] text-muted-foreground">
              {KEY.test(raw) ? shortAddress(raw, 12, 12) : raw}
            </span>
          </span>
        </button>
      ) : null}

      {mine.length ? (
        <section className="flex flex-col gap-1.5">
          <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Your decks
          </h3>
          {mine.map((deck) => {
            const picked = chosenDeck === deck.id;
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => pick(deck.name, deck.id)}
                aria-pressed={picked}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left transition-colors',
                  picked ? 'bg-accent' : 'bg-surface hover:bg-secondary',
                )}
              >
                <AccountAvatar account={deck} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.92rem] leading-tight font-semibold">{deck.name}</span>
                  <span className="block truncate text-[0.72rem] text-muted-foreground">{deck.handle}</span>
                </span>
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-full transition-colors',
                    picked ? 'bg-brand text-primary-foreground' : 'bg-secondary group-hover:bg-background',
                  )}
                >
                  {picked ? <Check className="size-3.5" /> : null}
                </span>
              </button>
            );
          })}
        </section>
      ) : null}

      {people.length ? (
        <ul className="flex flex-col gap-1.5">
          {mine.length ? (
            <h3 className="px-0.5 pt-1 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Collectors
            </h3>
          ) : null}
          {people.map((t) => {
            const picked = !chosenDeck && chosen === t.name;
            return (
              <li key={t.handle}>
                <button
                  type="button"
                  onClick={() => pick(t.name)}
                  aria-pressed={picked}
                  className={cn(
                    'group flex w-full items-center gap-3 rounded-2xl p-2.5 pr-4 text-left transition-colors',
                    picked ? 'bg-accent' : 'bg-surface hover:bg-secondary',
                  )}
                >
                  {t.who ? <AccountAvatar account={t.who} size={44} /> : <Avatar seed={t.handle} size={44} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.92rem] leading-tight font-semibold">{t.name}</span>
                    {/* The paymail is a name, so it is not in the mono face;
                        a key is a string of hex and should look like one. */}
                    <span
                      className={cn(
                        'block truncate text-[0.72rem] text-muted-foreground',
                        !t.paymail && 'font-mono text-[0.7rem]',
                      )}
                    >
                      {t.paymail ?? (t.who ? shortAddress(t.who.identityKey, 8, 8) : `@${t.handle}`)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full transition-colors',
                      picked ? 'bg-brand text-primary-foreground' : 'bg-secondary group-hover:bg-background',
                    )}
                  >
                    {picked ? <Check className="size-3.5" /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : unknown || mine.length ? null : (
        <p className="px-1 pt-6 text-center text-[0.85rem] text-pretty text-muted-foreground">
          Nobody here matches “{query}”. Paste a full identity key or a paymail and you can send to it anyway.
        </p>
      )}
    </BottomSheet>
  );
}
