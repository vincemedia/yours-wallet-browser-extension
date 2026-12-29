'use client';

import { create } from 'zustand';

/**
 * The product phase, and the demo switches beside it.
 *
 * Now / Next / Later models which release each capability belongs to, and the
 * prototype genuinely hides what is not in the selected phase — so Now can be
 * put in front of somebody without a running commentary about what to ignore.
 * Phases are cumulative: Next shows Now and Next, Later shows everything.
 *
 * `emptyDeck` is the other half of a demo: every screen in this app has an
 * empty state, almost none of them are reachable from seeded data, and an
 * empty state nobody can reach is an empty state nobody reviews.
 *
 * Kept out of `app-store` deliberately. That store holds what somebody did
 * with their wallet and is the thing a real backend would replace; this holds
 * two switches that would not exist in production at all.
 *
 */

export type Phase = 'now' | 'next' | 'later';

interface PhaseState {
  phase: Phase;
  setPhase: (phase: Phase) => void;
  /** Render as a wallet that holds nothing, without throwing the data away. */
  emptyDeck: boolean;
  setEmptyDeck: (on: boolean) => void;
  /**
   * Let things turn up while the app is open.
   *
   * On, because a collecting app where nothing ever arrives is the thing this
   * switch exists to disprove. Off for anybody recording a video, or walking
   * somebody through a screen that should hold still.
   */
  arrivals: boolean;
  setArrivals: (on: boolean) => void;
  /**
   * Whether the conversations are already going.
   *
   * On, because an inbox with people in it is the state the feature is for.
   * Off is the first run: nobody has written to you yet, and the empty state
   * is the one screen a messaging feature gets wrong most often.
   */
  chats: boolean;
  setChats: (on: boolean) => void;
}

// Each sandbox gets a fresh in-memory store. Closing the iframe discards it.
export const usePhaseStore = create<PhaseState>()((set) => ({
  phase: 'later',
  setPhase: (phase) => set({ phase }),
  emptyDeck: false,
  setEmptyDeck: (emptyDeck) => set({ emptyDeck }),
  arrivals: true,
  setArrivals: (arrivals) => set({ arrivals }),
  chats: true,
  setChats: (chats) => set({ chats }),
}));
