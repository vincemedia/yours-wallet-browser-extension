'use client';

import { create } from 'zustand';

/**
 * Whether the finder is open.
 *
 * A store of one boolean rather than context, because the thing that opens it
 * is a button in a header five screens have their own copy of, and the thing
 * that draws it is mounted once in the shell. Threading a callback between
 * those two through every screen in between is how a prop ends up in a file
 * that has no business knowing about search.
 *
 * Not persisted. A palette that is open when you come back tomorrow is a bug.
 */
export const useFinder = create<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
