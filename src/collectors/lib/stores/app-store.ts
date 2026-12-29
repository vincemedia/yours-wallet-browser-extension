'use client';

import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import {
  accountById,
  accounts,
  assetPrice,
  deckName,
  deckSeed,
  defaultAccountId,
  handleFor,
  type MadeDeck,
} from '@/lib/data/accounts';
import { sealedIds } from '@/lib/data/parcels';
import { SEEDED_SIGN_INS } from '@/lib/data/sign-ins';
import { BSV_USD } from '@/lib/data/market';
import type { Sponsorship } from '@/lib/data/slots';
import type { Arrival } from '@/lib/arrivals';
import { fingerprint } from '@/lib/rng';
import type { ChatMessage, DealState } from '@/lib/chat';
import type { Redemption } from '@/lib/redeem';
import { seedOf } from '@/lib/seed-phrase';
import type { Standing } from '@/lib/standing';
import type { ActivityEntry, ActivityKind, Folder, HandlePlan, Notification, Trade, TradeCounter } from '@/lib/types';

/**
 * Everything the prototype lets you change.
 *
 * The catalogue, the accounts and the market are fixed data; this store holds
 * only what a session does on top of them — which account is in front of you,
 * the folders you made, what you have minted, bought, offered on or dismissed.
 * Keeping the two apart means a reset is one `clear()` and never a reload of
 * twelve megabytes of artwork.
 */

/**
 * Take a picture off, if it is the one being worn.
 *
 * "Being worn" is not the same as "in `equipped`". A deck that has never
 * equipped anything has no entry at all and wears whatever it shipped with, so
 * comparing against `equipped[accountId]` alone misses exactly the case that
 * matters: burning the face you were given rather than one you chose, and
 * walking around afterwards wearing something that no longer exists.
 */
function unwear(
  equipped: Record<string, string | null>,
  accountId: string,
  collectibleId: string,
): Record<string, string | null> {
  const worn = accountId in equipped ? equipped[accountId] : (accountById.get(accountId)?.avatarItem ?? null);
  return worn === collectibleId ? { ...equipped, [accountId]: null } : equipped;
}

/** Two or four. Three columns sits between the two sizes that read well
 * — big enough to look at, or small enough to scan — and does neither. */
export type GridDensity = 2 | 4;
export type CollectionView = 'grid' | 'list' | 'album';

/** A reaction or a note, sent from one showcase to one handle. */
export interface Greeting {
  id: string;
  /** Bare handles, both ends. */
  from: string;
  to: string;
  kind: 'emoji' | 'note';
  body: string;
  at: string;
}
export type OwnedFilter = 'all' | 'owned' | 'missing';
export type SortKey = 'rarity' | 'recent' | 'price-asc' | 'price-desc' | 'name';

export interface Filters {
  query: string;
  collections: string[];
  rarities: string[];
  /** Trait name → accepted values. */
  traits: Record<string, string[]>;
  owned: OwnedFilter;
  sort: SortKey;
}

export const emptyFilters: Filters = {
  query: '',
  collections: [],
  rarities: [],
  traits: {},
  owned: 'all',
  sort: 'rarity',
};

export type DeckFinish = 'Matte' | 'Gloss' | 'Metallic';

interface AppState {
  finishes: Record<string, DeckFinish>;
  setFinish: (accountId: string, finish: DeckFinish) => void;
  haptics: boolean;
  setHaptics: (on: boolean) => void;
  activeAccountId: string;
  setAccount: (id: string) => void;

  /** Items acquired during the session, on top of the account's own holdings. */
  acquired: Record<string, string[]>;
  acquire: (accountId: string, ids: string[]) => void;

  /**
   * Items sold or traded away. Kept separately from `acquired` rather than
   * subtracted from it, because the fixed holdings in lib/data/accounts.ts are
   * not ours to edit and an item can be sold, re-bought and sold again.
   */
  sold: Record<string, string[]>;

  /**
   * What this session's trading did to each balance: accountId → assetId →
   * signed delta. A buy debits, a sale credits. Without it, spending eleven BSV
   * on a card leaves the Cash tab reporting the same balance it had before,
   * which is the sort of thing a prototype gets away with for exactly as long
   * as nobody checks.
   */
  ledger: Record<string, Record<string, number>>;

  /** Buy one collectible: it arrives, the money leaves. */
  buy: (accountId: string, input: { collectibleId: string; price: number; from?: string }) => void;
  /** Sell one collectible: it leaves, the money arrives. */
  sell: (accountId: string, input: { collectibleId: string; proceeds: number }) => void;
  /**
   * Take every offer at once.
   *
   * One update rather than a loop over `sell`, because six sales written one
   * at a time are six renders in which the deck owns a shrinking number of
   * cards and the balance has not caught up. The money moves once; the
   * activity still gets a row per card, because each card really did sell.
   */
  sellAll: (accountId: string, sales: { collectibleId: string; proceeds: number }[]) => void;

  /**
   * The same as `move`, for money.
   *
   * One update rather than a charge and a credit, because a transfer that
   * debits before it credits is a transfer that can be interrupted into thin
   * air, and two actions are two chances for a screen to render between them.
   */
  moveCash: (from: string, to: string, assetId: string, amount: number, note?: string) => void;

  /**
   * Shift collectibles from one of your decks to another.
   *
   * Three decks is the premise of the Decks tab — a showcase, a trading deck, a
   * watch list — and until now the only way to sort anything into them was to
   * send it to your own handle, which is a transaction with a counterparty who
   * is you.
   *
   * It is still two movements on the chain, so it is two rows in the feed: out
   * of one deck and into the other. A single "moved" event would be a tidier
   * lie, and the ledger has to match what an explorer would show.
   */
  move: (from: string, to: string, collectibleIds: string[]) => void;
  /**
   * Destroy one, on purpose.
   *
   * Burning is the one action in the app with no counterparty and no undo: the
   * item leaves the deck and no amount of money brings it back. It is also the
   * only honest way to say "this is mine and I can do what I like with it",
   * which is most of what owning something on a chain is for.
   */
  burn: (accountId: string, collectibleId: string) => void;
  /**
   * Blind Swap: one out, one in, neither of them chosen by you.
   *
   * Both sides move in a single action because they are a single transaction —
   * a swap that debits you now and credits you later is a swap that can fail
   * halfway, which is the one thing a swap must not do.
   */
  swap: (accountId: string, input: { gaveId: string; gotId: string; feeBsv: number }) => void;
  /** How many blind swaps this session has made. Seeds the next draw. */
  swaps: number;

  /**
   * Things people have sent you that you have not opened.
   *
   * A wrapped collectible is yours and is not in your collection: it is in the
   * pack it arrived in, and until you tear that open nobody — including you —
   * knows what it is. That is the whole of what the cent buys on the send
   * screen, so the state has to be real rather than a badge on something you
   * can already see.
   *
   * Ids only. What is inside is the catalogue's business; this list is just
   * which ones are still sealed.
   */
  parcels: Record<string, string[]>;
  /** Tear one open. It joins the deck, and the feed says so. */
  unwrap: (accountId: string, collectibleId: string) => void;
  /** Give one away. The same removal as a sale, with nothing coming back. */
  handOver: (
    accountId: string,
    collectibleId: string,
    to?: string,
    /** The line the sender wrote on it. At most 218 characters. */
    note?: string,
  ) => void;
  /** Hand items over in a swap, and take the other side's in return. */
  settleTrade: (accountId: string, input: { give: string[]; take: string[]; sweetener: number }) => void;

  folders: Folder[];
  createFolder: (name: string, opts?: { forTrade?: boolean; coverId?: string }) => string;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  toggleInFolder: (folderId: string, collectibleId: string) => void;
  /** Bulk filing: a selection goes in or comes out as one decision. */
  fileInFolder: (folderId: string, collectibleIds: string[], inside: boolean) => void;
  setFolderTrade: (id: string, forTrade: boolean) => void;

  /** Collections followed on top of the account's defaults. */
  followed: string[];
  toggleFollow: (slug: string) => void;

  /**
   * People you follow, by handle.
   *
   * Separate from `followed`, which is sets. A set is a thing you are trying
   * to finish and a person is somebody you might trade with, and conflating
   * the two would mean a feed that cannot tell you whose move it was.
   */
  followedPeople: string[];
  toggleFollowPerson: (handle: string) => void;

  /**
   * Names this wallet rents, by deck.
   *
   * The handle a deck ships with is free and cannot be taken away; this is the
   * one it chose. Kept here rather than on the account because it is a thing
   * that happened in this session, like everything else somebody bought — and
   * because releasing it has to put the free one back, which only works if the
   * free one was never overwritten.
   */
  /**
   * Money out for something that is not a collectible: a rented name, a
   * sponsored slot, a top-up's other side. One action rather than four
   * near-identical ones, because what changes between them is the sentence in
   * the activity feed and nothing else.
   */
  charge: (accountId: string, assetId: string, amount: number, note: string, to?: string) => void;
  /** The other direction. Only the demo bench uses it; nothing earns. */
  credit: (accountId: string, assetId: string, amount: number, note: string) => void;

  /**
   * One coin for another, at the rate the book is showing minus the spread.
   *
   * Both legs in one update: a swap that credits before it debits is a swap
   * that can be interrupted into free money, and two actions is two chances
   * for a screen to render between them.
   */
  convert: (accountId: string, input: { fromId: string; toId: string; sold: number; bought: number }) => void;

  /**
   * Slots in Explore this wallet has rented.
   *
   * One flat list rather than keyed by deck: a sponsored card is on the
   * Explore tab for everybody, so filing it under the deck that paid would
   * mean switching accounts changed what the shop looks like.
   */
  sponsorships: Sponsorship[];
  // The id is minted here: `Math.random` in a component is impure even inside
  // a handler, and the store is where every other id in this app comes from.
  sponsor: (s: Omit<Sponsorship, 'id'>) => void;
  unsponsor: (id: string) => void;

  handlePlans: Record<string, HandlePlan>;
  rentHandle: (accountId: string, plan: HandlePlan) => void;
  releaseHandle: (accountId: string) => void;

  /**
   * The collectible each account is wearing, where it is not the one it
   * shipped with. `null` is a decision rather than an absence — it means the
   * account was wearing something and took it off, and should fall back to its
   * marble rather than to the picture it started with.
   */
  equipped: Record<string, string | null>;
  equip: (accountId: string, collectibleId: string | null) => void;

  /**
   * A picture of your own, for a deck that would rather not wear a card.
   *
   * The sandbox keeps a thumbnail in memory only for this demo session.
   *
   * Beaten by nothing and beats everything: an upload is the most deliberate
   * choice of the three, so while one is set it is the picture, and taking it
   * off falls back to whatever card was being worn.
   */
  avatars: Record<string, string>;
  setAvatar: (accountId: string, dataUrl: string | null) => void;

  /**
   * Collections the user does not want to see.
   *
   * Hiding is about lists, not about access: a hidden set is kept out of
   * Explore, out of search and off the shelf, but its own screen still works
   * and anything you hold in it is still yours. A wallet that could make your
   * own property unreachable would be a wallet nobody should trust.
   */
  hidden: string[];
  toggleHidden: (slug: string) => void;
  showEverything: () => void;

  /**
   * Sets kept at the top of the shelf.
   *
   * The shelf sorts by how much of a set you hold, which is a good answer
   * until the set you are actually working on is the one you hold least of.
   * Pinning is how you say so. Most recent pin leads, so pinning something
   * again moves it to the front rather than doing nothing.
   */
  pinned: string[];
  togglePin: (slug: string) => void;

  /**
   * What each deck has chosen to show off, keyed by account.
   *
   * Empty means "pick for me": the showcase falls back to the dearest twelve,
   * which is the right answer until somebody disagrees with it. Curating is
   * therefore always additive — nobody has to build a showcase before they
   * have one.
   */
  showcase: Record<string, string[]>;
  toggleShowcase: (accountId: string, collectibleId: string) => void;

  /**
   * The one card a showcase leads with.
   *
   * Dearest-first is a good default and a bad rule: the most expensive thing
   * in a deck is often not the thing its owner would put on the wall, and a
   * showcase is the one screen in the app that is entirely about what you want
   * said about you. Unset falls back to the dearest, so it is a choice rather
   * than a setup step.
   */
  grails: Record<string, string>;
  setGrail: (accountId: string, collectibleId: string | null) => void;
  clearShowcase: (accountId: string) => void;

  /**
   * Swaps this session has proposed.
   *
   * Seeded trades arrive from nowhere; these are the ones you started, and
   * they belong in the same list as the rest — a proposal you cannot find
   * again is a proposal you have to remember you made.
   */
  proposals: Record<string, Trade[]>;
  propose: (
    accountId: string,
    input: {
      counterparty: string;
      counterpartyHandle: string;
      yours: string[];
      theirs: string[];
      note?: string;
    },
  ) => void;

  /**
   * What each deck is looking for, keyed by account.
   *
   * Public on purpose. A want list nobody can see is a note to self; a want
   * list a holder can see is the other half of a trade — which is the only
   * thing that turns a set you cannot finish alone into one you can.
   */
  wanted: Record<string, string[]>;
  toggleWanted: (accountId: string, collectibleId: string) => void;
  want: (accountId: string, collectibleIds: string[]) => void;

  /**
   * Cards whose own screen you have opened.
   *
   * Anything acquired this session and not in here is new — which is the only
   * useful meaning of "new" in a collection you are adding to. Not a date: a
   * card bought a week ago and never looked at is still a card you have not
   * looked at, and one opened the second it arrived is not news any more.
   */
  inspected: string[];
  markInspected: (collectibleId: string) => void;

  /** Offers and listings the user has made this session. */
  myOffers: { accountId: string; id: string; collection: string; collectibleId?: string; price: number; at: string }[];
  makeOffer: (offer: { collection: string; collectibleId?: string; price: number }) => void;
  cancelOffer: (id: string) => void;
  myListings: { accountId: string; id: string; collectibleId: string; price: number; at: string }[];
  listItem: (collectibleId: string, price: number) => void;
  cancelListing: (id: string) => void;

  /**
   * What this session did, in the same shape as the seeded feed.
   *
   * Without it the activity tab is a record of everything except the thing
   * you just did, which is the one entry anybody checks for.
   */
  log: ActivityEntry[];

  /**
   * Rounds of haggling, keyed by trade.
   *
   * Kept beside the proposals rather than inside them because the seeded
   * trades are data and this is what somebody did to them. Reading a trade
   * means reading both, which is what `lib/trade-terms.ts` is for.
   */
  counters: Record<string, TradeCounter[]>;
  counter: (tradeId: string, round: Omit<TradeCounter, 'id' | 'at'>) => void;

  /** Trade proposals answered. */
  tradeVerdicts: Record<string, 'accepted' | 'declined'>;
  answerTrade: (id: string, verdict: 'accepted' | 'declined') => void;

  readNotifications: string[];
  markRead: (id: string) => void;
  markAllRead: (ids: string[]) => void;

  /** Packs opened, so the reveal does not replay. */
  openedPacks: string[];
  openPack: (id: string) => void;

  view: {
    density: GridDensity;
    collection: CollectionView;
  };
  setDensity: (n: GridDensity) => void;
  setCollectionView: (v: CollectionView) => void;

  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;

  /**
   * Want lists with a number on them, per deck.
   *
   * The list of ids says what you are after; this says what you would pay and
   * whether the app should act on it. Kept apart from `wanted` on purpose: a
   * want is a wish and a standing want is an instruction, and conflating them
   * means every heart tapped on a card is a bid.
   */
  standing: Record<string, Standing[]>;
  /** Add or replace one, keyed by what it is pointed at. */
  stand: (accountId: string, next: Omit<Standing, 'id' | 'at'>) => void;
  unstand: (accountId: string, id: string) => void;

  /**
   * Websites this deck is signed in to.
   *
   * Per app rather than per deck, and deliberately: signing in is the deck
   * proving who it is, so the list belongs to whichever deck did it. Keyed by
   * deck id, seeded from `SEEDED_SIGN_INS` the first time a deck is asked
   * about, so the settings screen is not empty on a fresh install.
   */
  signIns: Record<string, string[]>;
  signIn: (accountId: string, siteId: string) => void;
  signOut: (accountId: string, siteIds: string[]) => void;
  /** Puts a set of sign-outs back, for the undo in the toast. */
  restoreSignIns: (accountId: string, siteIds: string[]) => void;

  /**
   * Things said to somebody from their showcase.
   *
   * A reaction or a line of text, addressed to a handle. Kept here rather than
   * in the seeded inbox because this is the one kind of notification somebody
   * using the prototype can cause: send one to a deck you also hold, switch to
   * it, and it is in the inbox. Nothing else on that screen can be made to
   * happen on demand.
   */
  greetings: Greeting[];
  greet: (greeting: Omit<Greeting, 'id' | 'at'>) => void;

  /**
   * Which page of the album each deck is open at.
   *
   * An album is a thing you leave your finger in. Opening a card out of a
   * sheet and coming back to the front cover means finding your place again
   * every single time, which is the one interaction on that screen that is
   * supposed to feel like an object.
   */
  albumPage: Record<string, number>;
  setAlbumPage: (accountId: string, page: number) => void;

  /** First-run: the long intro, and the small in-product coach marks. */
  seenIntro: boolean;
  setSeenIntro: (v: boolean) => void;
  seenCoach: string[];
  /** Puts the hints back, for the demo bench. */
  resetCoach: () => void;

  /**
   * A set is a thing to finish, so what you are missing is drawn alongside
   * what you hold, dimmed. For somebody who collects rather than completes,
   * two thirds of every screen is then other people's property — hence the
   * switch. Off, a set shows what is yours and nothing else.
   */
  showMissing: boolean;
  setShowMissing: (on: boolean) => void;
  /**
   * Lead with dollars rather than BSV.
   *
   * Off by default, because a collectible is priced on a chain and quoting the
   * dollar figure as *the* price makes it look denominated in money it is not.
   * On for everybody who has no feel for what 0.6423 means, which is most
   * people the first time. Only what a thing costs moves; fees and balances
   * are BSV amounts rather than prices and stay put.
   */
  fiatFirst: boolean;
  setFiatFirst: (on: boolean) => void;
  /** The lighter and the fire. Off by default on nothing else. */
  sound: boolean;
  setSound: (on: boolean) => void;
  /**
   * A cent to whoever built this, on every transaction. On by default and off
   * in one tap: a default nobody can find is not a donation, it is a fee.
   */
  roundUp: boolean;
  setRoundUp: (on: boolean) => void;
  /** Wrap what you send. A cent, and the thing arrives as a present. */
  giftWrap: boolean;
  setGiftWrap: (on: boolean) => void;

  /**
   * Decks you have put away.
   *
   * The demo's three decks are fixed data, so forgetting one cannot delete it;
   * it is listed here instead and every screen that draws decks filters on it.
   * Which is also how a real wallet works — the keys are still the keys, you
   * have just stopped watching that address.
   */
  forgotten: string[];
  forgetDeck: (id: string) => void;
  /** One of them back, which is what twelve words buy you. */
  rememberDeck: (id: string) => void;
  rememberDecks: () => void;

  /**
   * Physical items claimed from this wallet.
   *
   * Keyed by collectible, because the claim belongs to the thing rather than
   * to the deck that held it when the claim went in — sell a redeemed hoodie
   * and the buyer gets a redeemed hoodie, which is the only honest reading of
   * a garment that has already been posted.
   */
  redeemPass: (accountId: string, collectibleId: string) => void;
  redemptions: Record<string, Redemption>;
  redeem: (accountId: string, input: { collectibleId: string; name: string; size: string; to: string }) => void;

  /**
   * What you have said this session, by handle.
   *
   * Merged with the seeded transcript rather than replacing it, the same way
   * the activity feed folds this session into the history: a thread that
   * starts empty the moment you reply to it is a thread that just ate the
   * conversation you were replying to.
   */
  chats: Record<string, ChatMessage[]>;
  /** Returns the id it wrote, which is what a deal is answered by. */
  say: (handle: string, message: Omit<ChatMessage, 'id' | 'at' | 'from'>) => string;
  /** The same, from the other side. What they say back. */
  hear: (handle: string, message: Omit<ChatMessage, 'id' | 'at' | 'from'>) => void;
  /**
   * How every deal in a thread was answered, by message.
   *
   * Keyed on the message rather than held on it, because half the deals in
   * the app were written at build time: a seeded bid is part of a seeded
   * transcript and cannot be edited in place, and a deal whose state lives
   * with the transcript would forget it had been accepted the moment the
   * page reloaded.
   */
  chatDeals: Record<string, DealState>;
  settleChatDeal: (messageId: string, state: DealState) => void;
  /** Threads looked at, so the list can mark the rest. */
  readChats: string[];
  markChatRead: (handle: string) => void;

  /**
   * Things that turned up while the app was open.
   *
   * The seeded inbox in `lib/data/notifications.ts` is a history: it is the
   * same every time and it is already there when you arrive. This is the
   * other kind — what happened at twenty past, which is the only kind that
   * makes an inbox worth opening twice.
   */
  inbox: (Notification & { accountId: string })[];
  /**
   * Something arrived.
   *
   * One action for all three kinds because they are one event seen from three
   * angles, and because each has to move the holdings, write the activity row
   * and file the notification in a single update. Doing it in three calls is
   * three chances for a screen to render a deck that owns a card it has no
   * record of receiving.
   */
  arrive: (accountId: string, arrival: Arrival) => void;

  /**
   * Decks made in the app rather than shipped with it.
   *
   * The three demo decks are fixed data and cannot be added to, which made
   * the Decks tab a tab about three things you could only ever look at. A
   * deck made here is a row in this list and nothing else: the handle, the
   * address and the identity key all come back out of the seed, and every
   * screen reads it through `useAccount` alongside the three.
   */
  madeDecks: MadeDeck[];
  /**
   * Make a deck, or find the one these words already made.
   *
   * Returns the id either way, which is where the caller sends you next.
   * Switching to it is the caller's call: making a deck from the deck list
   * means going to it, and restoring one means landing on it, but neither is
   * something this should decide on anybody's behalf.
   */
  addDeck: (name: string, opts?: { words?: string[] }) => string;
  dismissCoach: (id: string) => void;

  reset: () => void;
}

/** Add to one account's running balance for one asset, without mutating. */
function applyDelta(
  ledger: Record<string, Record<string, number>>,
  accountId: string,
  assetId: string,
  delta: number,
): Record<string, Record<string, number>> {
  const forAccount = ledger[accountId] ?? {};
  return {
    ...ledger,
    [accountId]: { ...forAccount, [assetId]: (forAccount[assetId] ?? 0) + delta },
  };
}

/**
 * One line for the feed, timestamped now. Never called during render.
 *
 * Amounts are magnitudes: the row draws the sign from the kind, so a negative
 * number here renders as a double minus.
 */
function event(
  accountId: string,
  kind: ActivityKind,
  rest: Partial<ActivityEntry> & { amount?: number },
): ActivityEntry {
  const amount = rest.amount == null ? undefined : Math.abs(rest.amount);
  // Priced by what moved. Everything used to go through the BSV rate, which
  // is right for the nine kinds that are BSV and reports eight hundred Nanas
  // as fifteen thousand dollars.
  const rate = rest.assetId ? assetPrice(rest.assetId) : BSV_USD;
  return {
    ...rest,
    id: uid('ev'),
    kind,
    at: new Date().toISOString(),
    accountId,
    amount,
    usd: amount == null ? undefined : amount * rate,
  };
}

const uid = (prefix: string) =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;

/**
 * Folders the default account starts with, so the Collection tab is never bare.
 *
 * Two of them start with something in them. An empty shelf teaches you
 * nothing about what a shelf is for — you cannot see that a folder crosses
 * sets, or what the fan on its cover does, until there is something on it. The
 * picks come off the default deck's holdings, best first, which is also how
 * anybody would actually fill one.
 */
function seedFolders(): Folder[] {
  const held = accountById.get(defaultAccountId)?.owns ?? [];
  const pick = (from: number, count: number) => held.slice(from, from + count);
  return [
    {
      accountId: defaultAccountId,
      id: 'f_favourites',
      name: 'Favourites',
      items: pick(0, 6),
      forTrade: false,
      createdAt: new Date(2026, 8, 2).toISOString(),
    },
    {
      accountId: defaultAccountId,
      id: 'f_trade',
      name: 'For trade',
      items: [],
      forTrade: true,
      createdAt: new Date(2026, 8, 19).toISOString(),
    },
    {
      accountId: defaultAccountId,
      id: 'f_grails',
      name: 'The good ones',
      items: pick(6, 9),
      forTrade: false,
      createdAt: new Date(2026, 7, 14).toISOString(),
    },
    {
      accountId: defaultAccountId,
      id: 'f_pepes',
      name: 'Frogs, mostly',
      items: pick(15, 7),
      forTrade: false,
      createdAt: new Date(2026, 6, 28).toISOString(),
    },
  ];
}

function updateFolder(folder: Folder, items: string[]): Folder {
  return { ...folder, items, coverId: folder.coverId && items.includes(folder.coverId) ? folder.coverId : items[0] };
}

// When a card leaves, clear its display and sale state only in the sending deck.
function removeFromDeck(s: AppState, accountId: string, ids: string[]) {
  const gone = new Set(ids);
  return {
    equipped: ids.reduce((e, id) => unwear(e, accountId, id), s.equipped),
    folders: s.folders.map((f) =>
      f.accountId === accountId && f.items.some((id) => gone.has(id))
        ? updateFolder(
            f,
            f.items.filter((id) => !gone.has(id)),
          )
        : f,
    ),
    myListings: s.myListings.filter((l) => l.accountId !== accountId || !gone.has(l.collectibleId)),
    showcase: { ...s.showcase, [accountId]: (s.showcase[accountId] ?? []).filter((id) => !gone.has(id)) },
  };
}

// Each sandbox gets a fresh in-memory store. Closing the iframe discards it.
export const useApp = create<AppState>()((set, get) => ({
  activeAccountId: defaultAccountId,
  setAccount: (id) => {
    // A deck made in the app counts. Checking only the shipped three is
    // how a new deck becomes one you cannot switch into.
    const known = accounts.some((a) => a.id === id) || get().madeDecks.some((d) => d.id === id);
    if (!known || get().forgotten.includes(id)) return;
    set({ activeAccountId: id, filters: emptyFilters });
  },

  acquired: {},
  acquire: (accountId, ids) =>
    set((s) => ({
      acquired: {
        ...s.acquired,
        [accountId]: [...new Set([...(s.acquired[accountId] ?? []), ...ids])],
      },
      // Something you have is no longer something you are after.
      wanted: {
        ...s.wanted,
        [accountId]: (s.wanted[accountId] ?? []).filter((id) => !ids.includes(id)),
      },
      // Re-acquiring something you sold should bring it back, not leave it
      // in two lists at once.
      sold: {
        ...s.sold,
        [accountId]: (s.sold[accountId] ?? []).filter((id) => !ids.includes(id)),
      },
    })),

  sold: {},
  ledger: {},

  buy: (accountId, { collectibleId, price, from }) =>
    set((s) => ({
      acquired: {
        ...s.acquired,
        [accountId]: [...new Set([...(s.acquired[accountId] ?? []), collectibleId])],
      },
      sold: {
        ...s.sold,
        [accountId]: (s.sold[accountId] ?? []).filter((id) => id !== collectibleId),
      },
      ledger: applyDelta(s.ledger, accountId, 'bsv', -price),
      log: [
        event(accountId, 'buy', {
          collectibleId,
          assetId: 'bsv',
          amount: price,
          counterparty: from,
        }),
        ...s.log,
      ],
    })),

  handOver: (accountId, collectibleId, to, note) =>
    set((s) => ({
      sold: {
        ...s.sold,
        [accountId]: [...new Set([...(s.sold[accountId] ?? []), collectibleId])],
      },
      acquired: {
        ...s.acquired,
        [accountId]: (s.acquired[accountId] ?? []).filter((id) => id !== collectibleId),
      },
      ...removeFromDeck(s, accountId, [collectibleId]),
      log: [
        event(accountId, 'transfer-out', {
          collectibleId,
          counterparty: to,
          message: note || undefined,
        }),
        ...s.log,
      ],
    })),

  moveCash: (from, to, assetId, amount, note) =>
    set((s) => ({
      ledger: applyDelta(applyDelta(s.ledger, from, assetId, -amount), to, assetId, amount),
      log: [
        event(from, 'send', { assetId, amount, message: note, counterparty: to }),
        event(to, 'receive', { assetId, amount, message: note, counterparty: from }),
        ...s.log,
      ],
    })),

  parcels: sealedIds(),
  unwrap: (accountId, collectibleId) =>
    set((s) => ({
      parcels: {
        ...s.parcels,
        [accountId]: (s.parcels[accountId] ?? []).filter((id) => id !== collectibleId),
      },
      acquired: {
        ...s.acquired,
        [accountId]: [...new Set([...(s.acquired[accountId] ?? []), collectibleId])],
      },
      // No event. The pack already arrived, and that row is in the feed
      // waiting to stop drawing a wrapper — logging a second receive would
      // tell you twice that the same thing turned up once.
    })),

  swaps: 0,
  swap: (accountId, { gaveId, gotId, feeBsv }) =>
    set((s) => ({
      swaps: s.swaps + 1,
      acquired: {
        ...s.acquired,
        [accountId]: [...new Set([...(s.acquired[accountId] ?? []).filter((id) => id !== gaveId), gotId])],
      },
      sold: {
        ...s.sold,
        [accountId]: [...new Set([...(s.sold[accountId] ?? []).filter((id) => id !== gotId), gaveId])],
      },
      ledger: applyDelta(s.ledger, accountId, 'bsv', -feeBsv),
      ...removeFromDeck(s, accountId, [gaveId]),
      log: [event(accountId, 'swap', { collectibleId: gotId }), ...s.log],
    })),

  move: (from, to, collectibleIds) =>
    set((s) => {
      const ids = collectibleIds.filter(Boolean);
      if (!ids.length || from === to) return {};
      return {
        sold: {
          ...s.sold,
          [from]: [...new Set([...(s.sold[from] ?? []), ...ids])],
          [to]: (s.sold[to] ?? []).filter((id) => !ids.includes(id)),
        },
        acquired: {
          ...s.acquired,
          [to]: [...new Set([...(s.acquired[to] ?? []), ...ids])],
          [from]: (s.acquired[from] ?? []).filter((id) => !ids.includes(id)),
        },

        wanted: { ...s.wanted, [to]: (s.wanted[to] ?? []).filter((id) => !ids.includes(id)) },
        ...removeFromDeck(s, from, ids),
        log: [
          ...ids.map((id) => event(to, 'transfer-in', { collectibleId: id })),
          ...ids.map((id) => event(from, 'transfer-out', { collectibleId: id })),
          ...s.log,
        ],
      };
    }),

  burn: (accountId, collectibleId) =>
    set((s) => ({
      sold: {
        ...s.sold,
        [accountId]: [...new Set([...(s.sold[accountId] ?? []), collectibleId])],
      },
      acquired: {
        ...s.acquired,
        [accountId]: (s.acquired[accountId] ?? []).filter((id) => id !== collectibleId),
      },

      ...removeFromDeck(s, accountId, [collectibleId]),
      log: [event(accountId, 'burn', { collectibleId }), ...s.log],
    })),

  sell: (accountId, { collectibleId, proceeds }) =>
    set((s) => ({
      sold: {
        ...s.sold,
        [accountId]: [...new Set([...(s.sold[accountId] ?? []), collectibleId])],
      },
      acquired: {
        ...s.acquired,
        [accountId]: (s.acquired[accountId] ?? []).filter((id) => id !== collectibleId),
      },
      ledger: applyDelta(s.ledger, accountId, 'bsv', proceeds),

      ...removeFromDeck(s, accountId, [collectibleId]),
      log: [event(accountId, 'sell', { collectibleId, assetId: 'bsv', amount: proceeds }), ...s.log],
    })),

  sellAll: (accountId, sales) =>
    set((s) => {
      const ids = sales.map((x) => x.collectibleId);
      const gone = new Set(ids);
      const proceeds = sales.reduce((sum, x) => sum + x.proceeds, 0);
      return {
        sold: {
          ...s.sold,
          [accountId]: [...new Set([...(s.sold[accountId] ?? []), ...ids])],
        },
        acquired: {
          ...s.acquired,
          [accountId]: (s.acquired[accountId] ?? []).filter((id) => !gone.has(id)),
        },
        ledger: applyDelta(s.ledger, accountId, 'bsv', proceeds),
        ...removeFromDeck(s, accountId, ids),
        log: [
          ...sales.map((x) =>
            event(accountId, 'sell', {
              collectibleId: x.collectibleId,
              assetId: 'bsv',
              amount: x.proceeds,
            }),
          ),
          ...s.log,
        ],
      };
    }),

  settleTrade: (accountId, { give, take, sweetener }) =>
    set((s) => ({
      sold: {
        ...s.sold,
        [accountId]: [...new Set([...(s.sold[accountId] ?? []).filter((id) => !take.includes(id)), ...give])],
      },
      acquired: {
        ...s.acquired,
        [accountId]: [...new Set([...(s.acquired[accountId] ?? []), ...take].filter((id) => !give.includes(id)))],
      },
      ledger: applyDelta(s.ledger, accountId, 'bsv', sweetener),
      ...removeFromDeck(s, accountId, give),
      log: [
        ...take.map((id) => event(accountId, 'transfer-in', { collectibleId: id })),
        ...give.map((id) => event(accountId, 'transfer-out', { collectibleId: id })),
        ...(sweetener === 0
          ? []
          : [
              event(accountId, sweetener > 0 ? 'receive' : 'send', {
                assetId: 'bsv',
                amount: sweetener,
              }),
            ]),
        ...s.log,
      ],
    })),

  folders: seedFolders(),
  createFolder: (name, opts) => {
    const id = uid('f');
    set((s) => ({
      folders: [
        ...s.folders,
        {
          id,
          name,
          accountId: s.activeAccountId,
          items: [],
          forTrade: opts?.forTrade ?? false,
          coverId: opts?.coverId,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    return id;
  },
  renameFolder: (id, name) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.accountId === s.activeAccountId && f.id === id ? { ...f, name } : f)),
    })),
  deleteFolder: (id) =>
    set((s) => ({ folders: s.folders.filter((f) => f.accountId !== s.activeAccountId || f.id !== id) })),
  toggleInFolder: (folderId, collectibleId) => {
    const folder = get().folders.find((f) => f.id === folderId && f.accountId === get().activeAccountId);
    if (folder) get().fileInFolder(folderId, [collectibleId], !folder.items.includes(collectibleId));
  },
  fileInFolder: (folderId, collectibleIds, inside) =>
    set((s) => ({
      folders: s.folders.map((f) => {
        if (f.accountId !== s.activeAccountId || f.id !== folderId) return f;
        const items = inside
          ? [...new Set([...f.items, ...collectibleIds])]
          : f.items.filter((i) => !collectibleIds.includes(i));
        return updateFolder(f, items);
      }),
    })),
  setFolderTrade: (id, forTrade) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.accountId === s.activeAccountId && f.id === id ? { ...f, forTrade } : f)),
    })),

  equipped: {},
  equip: (accountId, collectibleId) => set((s) => ({ equipped: { ...s.equipped, [accountId]: collectibleId } })),

  avatars: {},
  setAvatar: (accountId, dataUrl) =>
    set((s) => {
      // Removed rather than set to empty: an absent key is "never picked
      // one", which is exactly what taking it off means.
      const next = { ...s.avatars };
      if (dataUrl) next[accountId] = dataUrl;
      else delete next[accountId];
      return { avatars: next };
    }),

  followed: [],
  toggleFollow: (slug) =>
    set((s) => ({
      followed: s.followed.includes(slug) ? s.followed.filter((x) => x !== slug) : [...s.followed, slug],
    })),

  convert: (accountId, { fromId, toId, sold, bought }) =>
    set((s) => ({
      ledger: applyDelta(applyDelta(s.ledger, accountId, fromId, -sold), accountId, toId, bought),
      log: [
        event(accountId, 'swap', {
          assetId: toId,
          amount: bought,
          note: `${fromId.toUpperCase()} to ${toId.toUpperCase()}`,
        }),
        ...s.log,
      ],
    })),

  charge: (accountId, assetId, amount, note, to) =>
    set((s) => ({
      ledger: applyDelta(s.ledger, accountId, assetId, -amount),
      log: [event(accountId, 'send', { assetId, amount, note, counterparty: to }), ...s.log],
    })),

  credit: (accountId, assetId, amount, note) =>
    set((s) => ({
      ledger: applyDelta(s.ledger, accountId, assetId, amount),
      log: [event(accountId, 'receive', { amount, note }), ...s.log],
    })),

  sponsorships: [],
  sponsor: (slot) =>
    set((s) => ({
      sponsorships: [{ ...slot, id: uid('sp') }, ...s.sponsorships],
    })),
  unsponsor: (id) => set((s) => ({ sponsorships: s.sponsorships.filter((x) => x.id !== id) })),

  handlePlans: {},
  signIns: {},
  rentHandle: (accountId, plan) => set((s) => ({ handlePlans: { ...s.handlePlans, [accountId]: plan } })),
  releaseHandle: (accountId) =>
    set((s) => {
      const next = { ...s.handlePlans };
      delete next[accountId];
      return { handlePlans: next };
    }),

  followedPeople: [],
  toggleFollowPerson: (handle) =>
    set((s) => ({
      followedPeople: s.followedPeople.includes(handle)
        ? s.followedPeople.filter((x) => x !== handle)
        : [handle, ...s.followedPeople],
    })),

  pinned: [],
  togglePin: (slug) =>
    set((s) => ({
      pinned: s.pinned.includes(slug) ? s.pinned.filter((x) => x !== slug) : [slug, ...s.pinned],
    })),

  hidden: [],
  toggleHidden: (slug) =>
    set((s) => ({
      hidden: s.hidden.includes(slug) ? s.hidden.filter((x) => x !== slug) : [...s.hidden, slug],
      // Hiding something you follow is a contradiction the lists cannot
      // resolve, so hiding wins and the follow goes.
      followed: s.hidden.includes(slug) ? s.followed : s.followed.filter((x) => x !== slug),
    })),
  showEverything: () => set({ hidden: [] }),

  myOffers: [],
  makeOffer: (offer) =>
    set((s) => ({
      myOffers: [
        { ...offer, accountId: s.activeAccountId, id: uid('mo'), at: new Date().toISOString() },
        ...s.myOffers,
      ],
    })),
  cancelOffer: (id) =>
    set((s) => ({ myOffers: s.myOffers.filter((o) => o.accountId !== s.activeAccountId || o.id !== id) })),

  counters: {},
  counter: (tradeId, round) =>
    set((s) => ({
      counters: {
        ...s.counters,
        [tradeId]: [...(s.counters[tradeId] ?? []), { ...round, id: uid('co'), at: new Date().toISOString() }],
      },
    })),

  proposals: {},
  propose: (accountId, input) =>
    set((s) => {
      const proposal: Trade = {
        id: uid('tp'),
        state: 'outgoing',
        counterparty: input.counterparty,
        counterpartyHandle: input.counterpartyHandle,
        theirs: input.theirs,
        yours: input.yours,
        sweetener: 0,
        at: new Date().toISOString(),
        note: input.note,
      };
      return {
        proposals: {
          ...s.proposals,
          [accountId]: [proposal, ...(s.proposals[accountId] ?? [])],
        },
      };
    }),

  wanted: {},
  toggleWanted: (accountId, collectibleId) =>
    set((s) => {
      const current = s.wanted[accountId] ?? [];
      return {
        wanted: {
          ...s.wanted,
          [accountId]: current.includes(collectibleId)
            ? current.filter((id) => id !== collectibleId)
            : [...current, collectibleId],
        },
      };
    }),
  want: (accountId, collectibleIds) =>
    set((s) => ({
      wanted: {
        ...s.wanted,
        [accountId]: [...new Set([...(s.wanted[accountId] ?? []), ...collectibleIds])],
      },
    })),

  inspected: [],
  markInspected: (collectibleId) =>
    set((s) => (s.inspected.includes(collectibleId) ? s : { inspected: [...s.inspected, collectibleId] })),

  grails: {},
  setGrail: (accountId, collectibleId) =>
    set((s) => {
      const next = { ...s.grails };
      if (collectibleId) next[accountId] = collectibleId;
      else delete next[accountId];
      return { grails: next };
    }),

  showcase: {},
  toggleShowcase: (accountId, collectibleId) =>
    set((s) => {
      const current = s.showcase[accountId] ?? [];
      const next = current.includes(collectibleId)
        ? current.filter((id) => id !== collectibleId)
        : [...current, collectibleId];
      return { showcase: { ...s.showcase, [accountId]: next } };
    }),
  clearShowcase: (accountId) => set((s) => ({ showcase: { ...s.showcase, [accountId]: [] } })),

  myListings: [],
  listItem: (collectibleId, price) =>
    set((s) => ({
      myListings: [
        { accountId: s.activeAccountId, id: uid('ml'), collectibleId, price, at: new Date().toISOString() },
        ...s.myListings.filter((l) => l.accountId !== s.activeAccountId || l.collectibleId !== collectibleId),
      ],
      log: [event(s.activeAccountId, 'listing', { collectibleId, amount: price }), ...s.log],
    })),
  cancelListing: (id) =>
    set((s) => ({ myListings: s.myListings.filter((l) => l.accountId !== s.activeAccountId || l.id !== id) })),

  log: [],

  tradeVerdicts: {},
  answerTrade: (id, verdict) => set((s) => ({ tradeVerdicts: { ...s.tradeVerdicts, [id]: verdict } })),

  readNotifications: [],
  markRead: (id) => set((s) => ({ readNotifications: [...new Set([...s.readNotifications, id])] })),
  markAllRead: (ids) => set((s) => ({ readNotifications: [...new Set([...s.readNotifications, ...ids])] })),

  openedPacks: [],
  openPack: (id) => set((s) => ({ openedPacks: [...new Set([...s.openedPacks, id])] })),

  view: { density: 2, collection: 'album' },
  setDensity: (density) => set((s) => ({ view: { ...s.view, density } })),
  setCollectionView: (collection) => set((s) => ({ view: { ...s.view, collection } })),

  filters: emptyFilters,
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  resetFilters: () => set({ filters: emptyFilters }),

  seenIntro: false,
  setSeenIntro: (seenIntro) => set({ seenIntro }),
  seenCoach: [],

  showMissing: true,
  setShowMissing: (on) => set({ showMissing: on }),

  fiatFirst: false,
  setFiatFirst: (on) => set({ fiatFirst: on }),
  finishes: {},
  setFinish: (accountId, finish) => set((s) => ({ finishes: { ...s.finishes, [accountId]: finish } })),
  haptics: true,
  setHaptics: (on) => set({ haptics: on }),
  sound: true,
  setSound: (on) => set({ sound: on }),
  roundUp: true,
  setRoundUp: (on) => set({ roundUp: on }),
  giftWrap: true,
  setGiftWrap: (on) => set({ giftWrap: on }),

  forgotten: [],
  forgetDeck: (id) =>
    set((s) => {
      const forgotten = [...new Set([...s.forgotten, id])];
      // Standing on the deck you just forgot is standing on nothing.
      const next = [...accounts, ...s.madeDecks].find((a) => !forgotten.includes(a.id));
      if (!next) return s;
      return {
        forgotten,
        activeAccountId: s.activeAccountId === id ? next.id : s.activeAccountId,
      };
    }),
  rememberDeck: (id) => set((s) => ({ forgotten: s.forgotten.filter((f) => f !== id) })),
  rememberDecks: () => set({ forgotten: [] }),

  chats: {},
  say: (handle, message) => {
    const id = uid('msg');
    set((s) => ({
      chats: {
        ...s.chats,
        [handle]: [...(s.chats[handle] ?? []), { ...message, id, at: new Date().toISOString(), from: 'me' }],
      },
    }));
    return id;
  },
  hear: (handle, message) =>
    set((s) => ({
      chats: {
        ...s.chats,
        [handle]: [
          ...(s.chats[handle] ?? []),
          { ...message, id: uid('msg'), at: new Date().toISOString(), from: handle },
        ],
      },
    })),
  chatDeals: {},
  settleChatDeal: (messageId, state) => set((s) => ({ chatDeals: { ...s.chatDeals, [messageId]: state } })),
  readChats: [],
  markChatRead: (handle) => set((s) => ({ readChats: [...new Set([...s.readChats, handle])] })),

  redeemPass: (accountId, collectibleId) =>
    set((s) =>
      s.log.some((e) => e.kind === 'redeem' && e.collectibleId === collectibleId)
        ? s
        : { log: [event(accountId, 'redeem', { collectibleId }), ...s.log] },
    ),
  redemptions: {},
  redeem: (accountId, { collectibleId, name, size, to }) =>
    set((s) => ({
      redemptions: {
        ...s.redemptions,
        [collectibleId]: {
          size,
          to,
          at: new Date().toISOString(),
          mine: true,
        },
      },
      log: [
        event(accountId, 'redeem', {
          collectibleId,
          note: `${name} · size ${size}`,
        }),
        ...s.log,
      ],
    })),

  inbox: [],
  arrive: (accountId, arrival) =>
    set((s) => {
      const at = new Date().toISOString();
      const note = (n: Omit<Notification, 'at' | 'read'> & { accountId?: string }) => ({
        ...n,
        accountId,
        at,
        read: false,
      });

      if (arrival.kind === 'gift') {
        const { item, from, note: said } = arrival;
        return {
          acquired: {
            ...s.acquired,
            [accountId]: [...new Set([...(s.acquired[accountId] ?? []), item.id])],
          },
          sold: {
            ...s.sold,
            [accountId]: (s.sold[accountId] ?? []).filter((id) => id !== item.id),
          },
          // Something that has turned up is no longer something you want.
          wanted: {
            ...s.wanted,
            [accountId]: (s.wanted[accountId] ?? []).filter((id) => id !== item.id),
          },
          log: [
            event(accountId, 'transfer-in', {
              collectibleId: item.id,
              counterparty: from,
              message: said,
            }),
            ...s.log,
          ],
          inbox: [
            note({
              id: uid('in'),
              kind: 'gift',
              title: `${from} sent you ${item.shortName}`,
              body: said,
              collectibleId: item.id,
              href: `/collectible/${encodeURIComponent(item.id)}`,
            }),
            ...s.inbox,
          ],
        };
      }

      if (arrival.kind === 'sale') {
        const { item, to, proceeds } = arrival;
        return {
          sold: {
            ...s.sold,
            [accountId]: [...new Set([...(s.sold[accountId] ?? []), item.id])],
          },
          acquired: {
            ...s.acquired,
            [accountId]: (s.acquired[accountId] ?? []).filter((id) => id !== item.id),
          },
          ledger: applyDelta(s.ledger, accountId, 'bsv', proceeds),
          ...removeFromDeck(s, accountId, [item.id]),
          log: [
            event(accountId, 'sell', {
              collectibleId: item.id,
              assetId: 'bsv',
              amount: proceeds,
              counterparty: to,
            }),
            ...s.log,
          ],
          inbox: [
            note({
              id: uid('in'),
              kind: 'sale',
              title: `${item.shortName} sold for ${proceeds.toFixed(4)} BSV`,
              body: `${to} bought it. The money is in this deck.`,
              collectibleId: item.id,
              href: '/activity',
            }),
            ...s.inbox,
          ],
        };
      }

      // The handle on an arrival goes to the toast, which offers a way
      // through to whoever sent it. Nothing in the ledger needs it.
      const { assetId, ticker, amount, from, note: said } = arrival;
      return {
        ledger: applyDelta(s.ledger, accountId, assetId, amount),
        log: [
          event(accountId, 'receive', {
            assetId,
            amount,
            counterparty: from,
            note: said,
          }),
          ...s.log,
        ],
        inbox: [
          note({
            id: uid('in'),
            kind: 'payment',
            title: `${from} sent you ${amount} ${ticker}`,
            body: said,
            href: '/coins',
          }),
          ...s.inbox,
        ],
      };
    }),

  madeDecks: [],
  addDeck: (name, { words } = {}) => {
    const restored = Boolean(words?.length);
    const { madeDecks, forgotten } = get();
    const clean = deckName(name) || 'New deck';
    // The phrase is the deck. Restoring the same twelve words twice has
    // to land on the deck they already made rather than on a second copy
    // of it, so the seed is the phrase itself and the id follows from it.
    // A deck made from nothing is seeded on its place in the list, which
    // is what lets the sheet show the address before it exists.
    const seed = restored ? seedOf(words!) : deckSeed(clean, madeDecks.length);
    const id = `d_${fingerprint(seed)}`;
    const already = madeDecks.find((d) => d.id === id);
    if (already) {
      // Put away and restored again is the case this exists for: the
      // words are the proof, so the deck comes back out.
      if (forgotten.includes(id)) {
        set({ forgotten: forgotten.filter((f) => f !== id) });
      }
      return id;
    }

    set({
      madeDecks: [
        ...madeDecks,
        {
          id,
          name: clean,
          handle: handleFor(clean, [...accounts.map((a) => a.handle.split('@')[0]), ...madeDecks.map((d) => d.handle)]),
          seed,
          createdAt: new Date().toISOString(),
          ...(restored ? { restored: true } : {}),
        },
      ],
    });
    return id;
  },
  dismissCoach: (id) => set((s) => ({ seenCoach: [...new Set([...s.seenCoach, id])] })),
  resetCoach: () => set({ seenCoach: [] }),

  albumPage: {},
  setAlbumPage: (accountId, page) => set((s) => ({ albumPage: { ...s.albumPage, [accountId]: page } })),

  standing: {},
  stand: (accountId, next) =>
    set((s) => {
      const mine = s.standing[accountId] ?? [];
      // One instruction per target. Two ceilings on the same set is two
      // answers to the same question, and the app would have to pick.
      const existing = mine.find((x) => x.kind === next.kind && x.target === next.target);
      const row: Standing = existing
        ? { ...existing, ...next }
        : { ...next, id: uid('st'), at: new Date().toISOString() };
      return {
        standing: {
          ...s.standing,
          [accountId]: [row, ...mine.filter((x) => x.id !== row.id)],
        },
      };
    }),
  unstand: (accountId, id) =>
    set((s) => ({
      standing: {
        ...s.standing,
        [accountId]: (s.standing[accountId] ?? []).filter((x) => x.id !== id),
      },
    })),

  greetings: [],
  greet: (greeting) =>
    set((s) => ({
      greetings: [{ ...greeting, id: uid('hi'), at: new Date().toISOString() }, ...s.greetings],
    })),

  signIn: (accountId, siteId) =>
    set((s) => {
      const current = s.signIns[accountId] ?? SEEDED_SIGN_INS;
      return {
        signIns: {
          ...s.signIns,
          [accountId]: [...new Set([...current, siteId])],
        },
      };
    }),
  signOut: (accountId, siteIds) =>
    set((s) => {
      const current = s.signIns[accountId] ?? SEEDED_SIGN_INS;
      return {
        signIns: {
          ...s.signIns,
          [accountId]: current.filter((id) => !siteIds.includes(id)),
        },
      };
    }),
  restoreSignIns: (accountId, siteIds) =>
    set((s) => {
      const current = s.signIns[accountId] ?? SEEDED_SIGN_INS;
      return {
        signIns: {
          ...s.signIns,
          [accountId]: [...new Set([...current, ...siteIds])],
        },
      };
    }),

  reset: () =>
    set({
      activeAccountId: defaultAccountId,
      acquired: {},
      log: [],
      sold: {},
      ledger: {},
      folders: seedFolders(),
      followed: [],
      hidden: [],
      pinned: [],
      equipped: {},
      avatars: {},
      grails: {},
      myOffers: [],
      myListings: [],
      tradeVerdicts: {},
      readNotifications: [],
      openedPacks: [],
      filters: emptyFilters,
      seenIntro: false,
      seenCoach: [],
      forgotten: [],
      madeDecks: [],
      inbox: [],
      redemptions: {},
      chats: {},
      chatDeals: {},
      readChats: [],
      swaps: 0,
      parcels: sealedIds(),
      showcase: {},
      inspected: [],
      wanted: {},
      proposals: {},
      counters: {},
      followedPeople: [],
      handlePlans: {},
      sponsorships: [],
      signIns: {},
      greetings: [],
      finishes: {},
      albumPage: {},
      standing: {},
    }),
}));

export const useDeckFolders = () =>
  useApp(useShallow((s) => s.folders.filter((f) => f.accountId === s.activeAccountId)));
export const useDeckListings = () =>
  useApp(useShallow((s) => s.myListings.filter((l) => l.accountId === s.activeAccountId)));
export const useDeckOffers = () =>
  useApp(useShallow((s) => s.myOffers.filter((o) => o.accountId === s.activeAccountId)));
