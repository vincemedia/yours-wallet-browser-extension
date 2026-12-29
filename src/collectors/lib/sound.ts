'use client';

import { useApp } from '@/lib/stores/app-store';

/**
 * The handful of sounds this wallet makes.
 *
 * Almost nothing here makes a noise, deliberately — a wallet that chirps at
 * every tap is a wallet people silence. The exceptions are the two moments
 * that are not really interface at all: a lighter being struck, and something
 * burning. Those are events, and an event you can hear is an event you believe.
 *
 * Every one is started by a tap, so there is no autoplay to be blocked, and
 * every one answers to the sound switch in Settings.
 */

const SOUNDS = {
  lighter: '/audio/lighter.mp3',
  burning: '/audio/burning.mp3',
} as const;

export type SoundName = keyof typeof SOUNDS;

/**
 * One element per sound, reused.
 *
 * A fresh `Audio` per play means a fresh download on a slow connection and a
 * handful of orphaned decoders on a fast one; rewinding the same element is
 * both cheaper and the only way to stop one that is still going.
 */
const PLAYERS = new Map<SoundName, HTMLAudioElement>();

function player(name: SoundName): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  const existing = PLAYERS.get(name);
  if (existing) return existing;
  const made = new Audio(SOUNDS[name]);
  made.preload = 'auto';
  PLAYERS.set(name, made);
  return made;
}

/**
 * The volume control, because iOS does not have one.
 *
 * `HTMLMediaElement.volume` is read-only on iOS — assigning to it is silently
 * ignored, and the hardware switch on the side of the phone is the only level
 * Apple will let a page change. So a fire that is meant to murmur at a fifth
 * plays at full, which is the difference between atmosphere and a fright.
 *
 * Routing the element through a gain node gets the level back: Web Audio is
 * not restricted the same way. The context is built on the first play, which
 * is already a tap, so it is never created suspended with nothing to resume
 * it. `createMediaElementSource` may be called only once per element, hence
 * the cache — and once an element is in the graph, all of its sound comes out
 * of the graph, so the gain is the only thing still worth setting.
 */
let context: AudioContext | null = null;
const LEVELS = new Map<SoundName, GainNode>();

function level(name: SoundName, audio: HTMLAudioElement): GainNode | null {
  const existing = LEVELS.get(name);
  if (existing) return existing;

  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  try {
    context ??= new Ctor();
    const gain = context.createGain();
    context.createMediaElementSource(audio).connect(gain);
    gain.connect(context.destination);
    LEVELS.set(name, gain);
    return gain;
  } catch {
    // No graph available — the element's own volume is the fallback, and on
    // iOS that means full. Better loud than silent.
    return null;
  }
}

/**
 * Plays one, and hands back the way to stop it.
 *
 * The stopper is the point: a two-second burn and a four-second recording of a
 * fire do not end together, and a sound still going after the thing that made
 * it has gone is the kind of detail that makes a prototype feel unfinished.
 */
export function play(
  name: SoundName,
  { volume = 1, loop = false }: { volume?: number; loop?: boolean } = {},
): () => void {
  if (!useApp.getState().sound) return () => {};
  const audio = player(name);
  if (!audio) return () => {};

  audio.loop = loop;
  const gain = level(name, audio);
  if (gain) {
    // Safari suspends a context that was built before the gesture landed.
    if (context?.state === 'suspended') void context.resume();
    gain.gain.value = volume;
    audio.volume = 1;
  } else {
    audio.volume = volume;
  }
  audio.currentTime = 0;
  // Rejected when the tab has no gesture to go on, which is not worth a toast.
  void audio.play().catch(() => {});

  return () => {
    audio.pause();
    audio.currentTime = 0;
  };
}

/** Warms the decoder, so the first strike is not half a second late. */
export function preload(...names: SoundName[]): void {
  for (const name of names) player(name)?.load();
}
