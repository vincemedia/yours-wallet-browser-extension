'use client';

import { useMemo } from 'react';
import { accountById, accounts, defaultAccountId, madeAccount, type MadeDeck } from '@/lib/data/accounts';
import { collections, collectionSize, getCollectible } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import { usePhaseStore } from '@/lib/stores/phase-store';
import type { Account, Collectible, Collection, HandlePlan } from '@/lib/types';

/**
 * The active account as the app actually sees it: the fixed demo holdings plus
 * whatever this session has minted, bought or followed on top.
 *
 * Components never read `accounts` directly for ownership — a card bought three
 * screens ago has to show as owned everywhere, immediately.
 */

export interface LiveAccount extends Account {
  /** Holdings including anything bought this session, minus anything sold. */
  ownedIds: Set<string>;
  /** Followed collections including anything added this session. */
  watchedSlugs: Set<string>;
  /** A picture of the user's own, which beats both the card and the marble. */
  avatarImage?: string;
}

export function useAccount(): LiveAccount {
  const activeAccountId = useApp((s) => s.activeAccountId);
  const forgotten = useApp((s) => s.forgotten);
  const made = useApp((s) => s.madeDecks);
  const acquired = useApp((s) => s.acquired);
  const sold = useApp((s) => s.sold);
  const ledger = useApp((s) => s.ledger);
  const followed = useApp((s) => s.followed);
  const equipped = useApp((s) => s.equipped);
  const avatars = useApp((s) => s.avatars);
  const handlePlans = useApp((s) => s.handlePlans);
  const empty = usePhaseStore((s) => s.emptyDeck);

  // A forgotten deck can still be the stored active one — a reload lands on
  // whichever is left rather than on a deck no screen will draw.
  const id = forgotten.includes(activeAccountId)
    ? (accounts.find((a) => !forgotten.includes(a.id))?.id ?? defaultAccountId)
    : activeAccountId;

  return useMemo(
    () =>
      liveAccount(id, {
        made,
        acquired,
        sold,
        ledger,
        followed,
        equipped,
        avatars,
        handlePlans,
        empty,
      }),
    [id, made, acquired, sold, ledger, followed, equipped, avatars, handlePlans, empty],
  );
}

// A deck can receive a token absent from its starting balances.
const tokenTypes = new Map(accounts.flatMap((a) => a.assets.map((asset) => [asset.id, asset] as const)));
function receivedTokens(base: Account, deltas: Record<string, number>) {
  return [...tokenTypes.values()]
    .filter((asset) => deltas[asset.id] !== undefined && !base.assets.some((a) => a.id === asset.id))
    .map((asset) => ({ ...asset, balance: 0 }));
}

interface Session {
  /** Decks made in the app, which the shipped catalogue has never heard of. */
  made: MadeDeck[];
  /**
   * The demo bench's empty-wallet switch.
   *
   * Applied here rather than by clearing the data, because the point is to
   * see what the app looks like with nothing in it and then to get everything
   * back — and because every screen reads holdings through this one function,
   * so one branch covers all of them.
   */
  empty?: boolean;
  acquired: Record<string, string[]>;
  sold: Record<string, string[]>;
  ledger: Record<string, Record<string, number>>;
  followed: string[];
  equipped: Record<string, string | null>;
  avatars: Record<string, string>;
  handlePlans: Record<string, HandlePlan>;
}

/**
 * One account, with the session's trading folded in.
 *
 * Balances are the fixed holding plus the ledger rather than a mutable number,
 * so a reset is still one call and the demo data stays the demo data. Clamped
 * at zero: an overdraft is not a state this product has, and the buy flow
 * refuses before it could happen anyway.
 */
export function liveAccount(id: string, session: Session): LiveAccount {
  const base = baseAccount(id, session.made);
  const gained = session.acquired[base.id] ?? [];
  const lost = new Set(session.sold[base.id] ?? []);
  const deltas = session.ledger[base.id] ?? {};
  // `undefined` means untouched and keeps the picture the account shipped
  // with; `null` means taken off, and the marble is the right answer.
  const worn = base.id in session.equipped ? session.equipped[base.id] : base.avatarItem;
  // A rented name stands in front of the free one everywhere a handle is
  // shown. The free one is never overwritten, which is what makes releasing a
  // rented name a one-liner rather than a guess at what it used to be.
  const rented = session.handlePlans[base.id];

  return {
    ...base,
    handle: rented ? `${rented.name}@yours.org` : base.handle,
    avatarItem: session.empty ? undefined : (worn ?? undefined),
    // An upload beats a worn card, which beats the marble. The empty-deck
    // switch is about holdings, so a picture you chose yourself survives it;
    // a card you are wearing does not, because you are not holding it.
    avatarImage: session.avatars[base.id],
    assets: [...base.assets, ...receivedTokens(base, deltas)].map((asset) => ({
      ...asset,
      balance: session.empty ? 0 : Math.max(0, asset.balance + (deltas[asset.id] ?? 0)),
    })),
    ownedIds: session.empty ? new Set<string>() : new Set([...base.owns, ...gained].filter((item) => !lost.has(item))),
    watchedSlugs: session.empty ? new Set<string>() : new Set([...base.watching, ...session.followed]),
  };
}

/**
 * The deck this id names, shipped or made.
 *
 * A made deck is not in the catalogue — it was made on this phone — so a
 * lookup that only asks the catalogue quietly hands back the default deck, and
 * the app shows somebody else's collection under the new deck's name.
 */
function baseAccount(id: string, made: MadeDeck[]): Account {
  const shipped = accountById.get(id);
  if (shipped) return shipped;
  const mine = made.find((d) => d.id === id);
  if (mine) return madeAccount(mine);
  return accountById.get(defaultAccountId)!;
}

/** Every account still being watched, with the session folded in. */
export function useLiveAccounts(): LiveAccount[] {
  const forgotten = useApp((s) => s.forgotten);
  const made = useApp((s) => s.madeDecks);
  const acquired = useApp((s) => s.acquired);
  const sold = useApp((s) => s.sold);
  const ledger = useApp((s) => s.ledger);
  const followed = useApp((s) => s.followed);
  const equipped = useApp((s) => s.equipped);
  const avatars = useApp((s) => s.avatars);
  const handlePlans = useApp((s) => s.handlePlans);
  const empty = usePhaseStore((s) => s.emptyDeck);

  return useMemo(
    () =>
      // Made decks after the shipped three, in the order they were made, so
      // the stack grows downward rather than reshuffling itself.
      [...accounts.map((a) => a.id), ...made.map((d) => d.id)]
        .filter((id) => !forgotten.includes(id))
        .map((id) =>
          liveAccount(id, {
            made,
            acquired,
            sold,
            ledger,
            followed,
            equipped,
            avatars,
            handlePlans,
            empty,
          }),
        ),
    [forgotten, made, acquired, sold, ledger, followed, equipped, avatars, handlePlans, empty],
  );
}

export function useAccounts(): Account[] {
  return accounts;
}

/**
 * Decks made in the app, as plain accounts.
 *
 * For the screens that have to resolve a name to a deck without caring what
 * it holds — the public showcase, which is reached by handle and would
 * otherwise 404 on a deck made two minutes ago.
 */
export function useMadeAccounts(): Account[] {
  const made = useApp((s) => s.madeDecks);
  return useMemo(() => made.map(madeAccount), [made]);
}

export interface CollectionHolding {
  collection: Collection;
  owned: Collectible[];
  missing: Collectible[];
  /** 0–1 */
  completion: number;
}

/** Every collection the account has at least one of, most complete first. */
export function useHoldings(): CollectionHolding[] {
  const account = useAccount();
  return useMemo(() => {
    // Grouped from what is held rather than filtered out of each set: a
    // million-fox collection cannot be walked, and a fox bought on the way
    // past is not in the twenty we downloaded.
    const held = new Map<string, Collectible[]>();
    for (const id of account.ownedIds) {
      const item = getCollectible(id);
      if (!item) continue;
      held.set(item.collection, [...(held.get(item.collection) ?? []), item]);
    }

    return collections
      .map((collection) => {
        const owned = held.get(collection.slug) ?? [];
        const ownedIds = new Set(owned.map((i) => i.id));
        return {
          collection,
          owned,
          missing: collection.items.filter((i) => !ownedIds.has(i.id)),
          completion: owned.length / collectionSize(collection),
        };
      })
      .filter((h) => h.owned.length > 0)
      .sort((a, b) => b.owned.length - a.owned.length);
  }, [account]);
}

/** Collections followed but not held — the watchlist proper. */
export function useWatchlist(): Collection[] {
  const account = useAccount();
  return useMemo(
    () =>
      collections.filter((c) => account.watchedSlugs.has(c.slug) && !c.items.some((i) => account.ownedIds.has(i.id))),
    [account],
  );
}

export function useOwnedItems(): Collectible[] {
  const account = useAccount();
  return useMemo(() => [...account.ownedIds].map(getCollectible).filter(Boolean) as Collectible[], [account]);
}

export function useOwns(id: string | undefined): boolean {
  const account = useAccount();
  return id ? account.ownedIds.has(id) : false;
}
