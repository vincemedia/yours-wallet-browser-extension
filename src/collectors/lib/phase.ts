'use client';

import { usePhaseStore, type Phase } from '@/lib/stores/phase-store';

/**
 * Which release each capability belongs to.
 *
 * Assigned on three axes at once: what it is worth to somebody using it, what
 * it costs to build, and what it cannot be built without. A thing the wallet
 * can do on its own, that a collector would feel on the first run, is Now. A
 * thing that needs other people — a book, a counterparty, a want list with
 * somebody on the other end — is Next, because none of it works in an empty
 * room. A thing that needs an operation rather than a piece of work (a
 * registry, ad sales, liquidity, compliance) is Later.
 *
 * The honest version of that last line: Later is not "harder". Most of it is
 * easier to build than the swap matcher. It is where it is because shipping it
 * means running something, and running something is a different kind of
 * commitment than deploying something.
 *
 * Phases are cumulative: a capability marked `next` is present in Next and in
 * Later. Anything not listed is always present, which covers the shell, the
 * navigation and every screen that only reads what already exists.
 */

const ORDER: Record<Phase, number> = { now: 0, next: 1, later: 2 };

export const PHASES: Phase[] = ['now', 'next', 'later'];

export const PHASE_LABELS: Record<Phase, string> = {
  now: 'Now',
  next: 'Next',
  later: 'Later',
};

/** One line on what each release is for, above its checklist. */
export const PHASE_SUMMARY: Record<Phase, string> = {
  now: 'A wallet that is worth opening with nobody else in it. Your collection, properly shown, with the keys to it.',
  next: 'The other people. A book to buy from, lists that match, and somebody on the end of a swap.',
  later: 'The parts that need running rather than building: a namespace, ad sales, and a market to make.',
};

export interface PhaseFeature {
  key: string;
  label: string;
  phase: Phase;
  /** Why it sits where it sits. The first question anybody asks of a roadmap. */
  because: string;
}

export const PHASE_FEATURES: PhaseFeature[] = [
  /* ---------------- Now: nothing outside this phone is required -------- */
  {
    key: 'collection',
    label: 'The shelf: sets, grid and binder',
    phase: 'now',
    because:
      'The whole premise. Every other wallet shows these as a list of hashes; showing them as a collection is the product, and it reads from data that is already on the device.',
  },
  {
    key: 'card',
    label: 'The card: tilt, foil and zoom',
    phase: 'now',
    because:
      'The cheapest thing in the app that makes somebody say it feels like a collection rather than a database. No dependency on anything.',
  },
  {
    key: 'rarity',
    label: 'Rarity measured from traits',
    phase: 'now',
    because:
      'Counted at build time from the set itself. It costs one pass over the data and is the difference between a claim and a fact.',
  },
  {
    key: 'decks',
    label: 'Several decks under one phrase',
    phase: 'now',
    because:
      'Collectors already separate what they trade from what they keep. Doing it with derivation is standard work and changes how the whole app is used.',
  },
  {
    key: 'keys',
    label: 'Keys and backup',
    phase: 'now',
    because: 'A wallet that cannot be backed up is not a wallet. Non-negotiable in the first release.',
  },
  {
    key: 'receive',
    label: 'Receive: handle, code and key',
    phase: 'now',
    because: 'Half of a wallet, and it needs nothing but an address.',
  },
  {
    key: 'send',
    label: 'Send cash and collectibles',
    phase: 'now',
    because: 'The other half. Sending a collectible is the same transaction shape as sending a coin.',
  },
  {
    key: 'activity',
    label: 'Activity and transaction detail',
    phase: 'now',
    because: 'Reads the chain and the session. Nothing has to be built for anybody else first.',
  },
  {
    key: 'folders',
    label: 'Folders you make yourself',
    phase: 'now',
    because: 'Local, private, and the first thing anybody does with more than fifty things. Pure client state.',
  },
  {
    key: 'hidden',
    label: 'Hiding a set',
    phase: 'now',
    because:
      'An airdropped set nobody asked for is the most common complaint about every wallet in this category, and the fix is one list.',
  },
  {
    key: 'showcase',
    label: 'Public showcase',
    phase: 'now',
    because:
      'The cheapest adoption lever here: a page a collector sends somebody is the only part of this app that markets it. Static, and needs no account on the other end.',
  },
  {
    key: 'welcome',
    label: 'First-run introduction',
    phase: 'now',
    because: 'Presentation only, and it decides whether anybody reaches the second screen.',
  },
  {
    key: 'signin',
    label: 'Sign in to websites with a deck',
    phase: 'now',
    because:
      'The cheapest reason to keep a wallet installed: it signs you in to things. One screen, one signature, and nothing on the other end of it to build.',
  },
  {
    key: 'handles',
    label: 'Rented @yours.org handles',
    phase: 'now',
    because:
      'A name is the first thing somebody chooses and the thing they tell other people, so it has to be there on day one. The registry behind it is work, but it is work that cannot wait for a market to exist first.',
  },
  {
    key: 'notifications',
    label: 'Notifications',
    phase: 'now',
    because: 'Reads what already happened. Cheap, and the reason anybody comes back.',
  },

  /* ---------------- Next: needs other people in the room --------------- */
  {
    key: 'book',
    label: 'The book: listings and buying',
    phase: 'next',
    because:
      'High value and not hard, but a marketplace with no sellers is an empty screen, and it needs the first release to have put collections in front of people.',
  },
  {
    key: 'selling',
    label: 'Listing and selling into offers',
    phase: 'next',
    because:
      'The other side of the book. Worthless before there are buyers, which is why it is not in the same release as the shelf.',
  },
  {
    key: 'offers',
    label: 'Offers on an item and a set',
    phase: 'next',
    because:
      'What makes a thin market work at all: a standing bid is liquidity where listings are not. Depends on the book existing.',
  },
  {
    key: 'gaps',
    label: 'Fill the gaps in one act',
    phase: 'next',
    because:
      'The strongest single feature in the app, and entirely parasitic on listings: it cannot assemble a basket from a book that is empty.',
  },
  {
    key: 'wants',
    label: 'Want lists, published and matched',
    phase: 'next',
    because:
      'Cheap to build and useless alone. One want list is a notepad; the value arrives at the second one, so it ships with the people.',
  },
  {
    key: 'standing',
    label: 'Want lists that act on their own',
    phase: 'next',
    because:
      'A ceiling turns a notepad into an instruction, and the three things that follow are free once the book exists: tell you, bid for you, and take a whole set as one line. Useless without listings to watch, which is why it ships with them.',
  },
  {
    key: 'bids',
    label: 'Offers on what you hold',
    phase: 'next',
    because:
      'The same screen as the want list, pointed the other way, and the half where money comes back. Free once the book exists; worthless before it, because an empty offers screen is a screen that says nobody wants your things.',
  },
  {
    key: 'community',
    label: 'Community: matches, feed and following',
    phase: 'next',
    because:
      'Reads the want lists and the holdings and finds the two-sided swaps. Highest value of anything in Next, and it cannot exist before them.',
  },
  {
    key: 'trades',
    label: 'Swaps between collectors',
    phase: 'next',
    because:
      'The oldest thing in collecting and the thing a chain is genuinely better at than a marketplace. Needs a counterparty and an escrow shape.',
  },
  {
    key: 'explore',
    label: 'Explore: featured, trending, stories',
    phase: 'next',
    because:
      'Discovery is only worth building once there is a market to discover. Editorial is cheap; the volume figures under it are not.',
  },
  {
    key: 'packs',
    label: 'Packs, wrapping and opening',
    phase: 'next',
    because:
      'Pure delight and moderate work. It earns its place once things are moving between people, and not before.',
  },
  {
    key: 'blind',
    label: 'Blind swap',
    phase: 'next',
    because:
      'Needs a pile deep enough to draw from, which means it needs the inventory the book brings. Ten cents a go once it exists.',
  },
  {
    key: 'tip',
    label: 'A cent to the team per transaction',
    phase: 'next',
    because:
      'Nothing to build and nothing to run, but it needs transactions to ride on, so it arrives with the ones that make them.',
  },
  {
    key: 'models',
    label: '3D collectibles',
    phase: 'next',
    because:
      'A real differentiator for the sets that ship geometry, and a pipeline question rather than a hard one. Not worth the megabytes before there is a market for those sets.',
  },

  /* ---------------- Later: needs running, not building ----------------- */
  {
    key: 'sponsored',
    label: 'Sponsored slots in Explore',
    phase: 'later',
    because:
      'Ad inventory needs ad operations: review, moderation, refunds, and a policy for what cannot be promoted. Easy to build, costly to be responsible for.',
  },
  {
    key: 'dex',
    label: 'Built-in swap and top-up',
    phase: 'later',
    because:
      'Quoting a spread means holding inventory on both sides and answering to whoever regulates that. The furthest thing here from a front-end problem.',
  },
  {
    key: 'launchpad',
    label: 'Launchpad and minting',
    phase: 'later',
    because:
      'Letting other people mint into this app makes us responsible for what they mint. That is a moderation programme before it is a feature.',
  },
];

/** Is this capability present in the given phase? */
export function isVisibleInPhase(key: string, phase: Phase): boolean {
  const feature = PHASE_FEATURES.find((f) => f.key === key);
  if (!feature) return true;
  return ORDER[feature.phase] <= ORDER[phase];
}

/** Reactive: is this capability present right now? */
export function useIsVisible(key: string): boolean {
  const phase = usePhaseStore((s) => s.phase);
  return isVisibleInPhase(key, phase);
}

/**
 * Which capability gates a route, or null where the route is always allowed.
 *
 * Only whole surfaces are listed. Gating a button inside a screen that is
 * itself present produces a screen with a hole in it, which demonstrates
 * nothing; gating the screen demonstrates the release.
 */
export function featureForPath(pathname: string): string | null {
  if (pathname.startsWith('/wants')) return 'standing';
  if (pathname.startsWith('/offers')) return 'bids';
  if (pathname.startsWith('/community')) return 'community';
  if (pathname.startsWith('/promote')) return 'sponsored';
  if (pathname.startsWith('/coins/swap')) return 'dex';
  if (pathname.startsWith('/settings/handle')) return 'handles';
  if (pathname.startsWith('/blind')) return 'blind';
  if (pathname.startsWith('/market/launchpad')) return 'launchpad';
  if (pathname.startsWith('/market/trades')) return 'trades';
  if (pathname.startsWith('/market/buy')) return 'book';
  if (pathname.startsWith('/market')) return 'explore';
  return null;
}
