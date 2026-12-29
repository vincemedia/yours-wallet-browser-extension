'use client';

import { useState } from 'react';

/**
 * Picking several things at once.
 *
 * Deliberately not in the store: a selection belongs to the screen you made it
 * on. Leaving one behind to be found later, half-remembered, on a different
 * tab, is how bulk actions end up doing something to the wrong forty items.
 */
export function useSelection() {
  const [active, setActive] = useState(false);
  const [ids, setIds] = useState<string[]>([]);

  return {
    active,
    ids,
    count: ids.length,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) =>
      setIds((current) => (current.includes(id) ? current.filter((i) => i !== id) : [...current, id])),
    /** Select every one of `all`, or clear if they are already all selected. */
    toggleAll: (all: string[]) =>
      setIds((current) => (all.length === current.length && all.every((id) => current.includes(id)) ? [] : all)),
    clear: () => setIds([]),
    start: () => setActive(true),
    stop: () => {
      setActive(false);
      setIds([]);
    },
  };
}
