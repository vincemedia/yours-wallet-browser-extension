import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * False on the server and in the first client render, true after: for
 * anything that differs between the two (the theme, what's in storage).
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
