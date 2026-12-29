import { useEffect, useRef } from 'react';

// Only the screen that started an animation may finish it or redirect the visitor.
export function useScreenTimeout() {
  const pending = useRef(new Set<number>());
  useEffect(() => {
    const timers = pending.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);
  return (run: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      pending.current.delete(id);
      run();
    }, delay);
    pending.current.add(id);
  };
}
