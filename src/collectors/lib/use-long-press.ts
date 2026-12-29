'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Press and hold.
 *
 * The gesture every phone already teaches — hold a thing to find out what you
 * can do with it — on a tile that is otherwise a link. Three details make it
 * work rather than merely fire:
 *
 * A few pixels of movement cancels it, so a hold that turns into a scroll is a
 * scroll. The click that follows the release is swallowed, or a long press
 * would open the menu and then navigate out from under it. And a right-click
 * does the same thing, because on a desktop that is the same intent.
 */

/** How far a finger may wander before it is a scroll rather than a hold. */
const SLOP = 10;

export function useLongPress(onFire: () => void, ms = 440) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const from = useRef({ x: 0, y: 0 });
  const fire = useRef(onFire);

  useEffect(() => {
    fire.current = onFire;
  });

  const stop = useCallback(() => {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      fired.current = false;
      from.current = { x: e.clientX, y: e.clientY };
      stop();
      timer.current = window.setTimeout(() => {
        fired.current = true;
        fire.current();
      }, ms);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (timer.current == null) return;
      const moved = Math.abs(e.clientX - from.current.x) > SLOP || Math.abs(e.clientY - from.current.y) > SLOP;
      if (moved) stop();
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onContextMenu: (e: React.MouseEvent) => {
      // The desktop half of the same gesture.
      e.preventDefault();
      stop();
      fired.current = true;
      fire.current();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!fired.current) return;
      e.preventDefault();
      e.stopPropagation();
      fired.current = false;
    },
  };
}
