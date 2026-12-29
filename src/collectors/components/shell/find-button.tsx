'use client';

import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFinder } from '@/lib/use-finder';

/**
 * The finder, from anywhere.
 *
 * In the same slot on every top-level screen as the scanner, and for the same
 * reason: what you are looking for has nothing to do with which tab you
 * happened to leave the app on. A search that only exists on the screen whose
 * list it filters is five separate searches, none of which can find a person,
 * a folder or a deck.
 */
export function FindButton() {
  const setOpen = useFinder((s) => s.setOpen);

  return (
    <Button variant="secondary" size="icon-xl" aria-label="Find anything" onClick={() => setOpen(true)}>
      <Search className="size-[1.1rem]" />
    </Button>
  );
}
