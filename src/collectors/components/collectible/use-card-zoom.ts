'use client';

import { useRef, useState, useEffect, type PointerEvent } from 'react';
import { useMotionValue } from 'motion/react';

type Point = { x: number; y: number };
type Touch = PointerEvent<HTMLButtonElement>;
const clamp = (value: number, bound: number) => Math.max(-bound, Math.min(bound, value));

/** Pinch around the fingers' midpoint. Keep the hit area untransformed
 * so scale and pan don't feed back into the next pointer measurement. */
export function useCardZoom(cancelTurn: () => void) {
  const [enlarged, setEnlarged] = useState(false);
  const scale = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const fingers = useRef(new Map<number, Point>());
  const zooming = useRef(false);
  const moved = useRef(false);
  const origin = useRef({ x: 0, y: 0, width: 0, height: 0 });

  function reset() {
    setEnlarged(false);
    scale.set(1);
    x.set(0);
    y.set(0);
  }

  function position(value: number, left: number, top: number) {
    const { width, height } = origin.current;
    if (scale.get() > 1 !== value > 1) setEnlarged(value > 1);
    scale.set(value);
    x.set(clamp(left, (width * (value - 1)) / 2));
    y.set(clamp(top, (height * (value - 1)) / 2));
  }

  const target = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = target.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = node.getBoundingClientRect();
      origin.current = bounds;
      const next = clamp(scale.get() * Math.exp(-event.deltaY * 0.002), 3.5);
      if (next <= 1.01) {
        reset();
        return;
      }
      const factor = next / scale.get() - 1;
      position(
        next,
        x.get() + (x.get() - event.clientX + bounds.left + bounds.width / 2) * factor,
        y.get() + (y.get() - event.clientY + bounds.top + bounds.height / 2) * factor,
      );
    };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [scale, x, y]);

  function down(e: Touch) {
    if (e.button !== 0) return false;
    const points = fingers.current;
    if (!points.size) {
      moved.current = false;
      zooming.current = scale.get() > 1;
      const rect = e.currentTarget.getBoundingClientRect();
      origin.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        width: rect.width,
        height: rect.height,
      };
    }
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size > 1) {
      cancelTurn();
      zooming.current = true;
      moved.current = true;
    }
    if (zooming.current) e.currentTarget.setPointerCapture(e.pointerId);
    return zooming.current;
  }

  function move(e: Touch) {
    const points = fingers.current;
    const old = points.get(e.pointerId);
    if (!old) return scale.get() > 1;
    const dx = e.clientX - old.x;
    const dy = e.clientY - old.y;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!zooming.current) return false;
    if (Math.abs(dx) + Math.abs(dy) > 1) moved.current = true;
    if (points.size === 1) {
      position(scale.get(), x.get() + dx, y.get() + dy);
    } else if (points.size === 2) {
      const other = [...points].find(([id]) => id !== e.pointerId)![1];
      const distance = Math.max(1, Math.hypot(other.x - old.x, other.y - old.y));
      const ratio = Math.hypot(other.x - e.clientX, other.y - e.clientY) / distance;
      const next = Math.min(3.5, Math.max(1, scale.get() * ratio));
      const factor = next / scale.get() - 1;
      const cx = (old.x + other.x) / 2 - origin.current.x;
      const cy = (old.y + other.y) / 2 - origin.current.y;
      position(next, x.get() + dx / 2 + (x.get() - cx) * factor, y.get() + dy / 2 + (y.get() - cy) * factor);
    }
    return true;
  }

  function end(e: Touch) {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size && scale.get() < 1.04) reset();
    return zooming.current;
  }

  return {
    target,
    enlarged,
    scale,
    x,
    y,
    down,
    move,
    end,
    reset,
    consumeClick() {
      if (!zooming.current) return false;
      if (!moved.current) reset();
      return true;
    },
  };
}
