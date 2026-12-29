'use client';

import { useRef, type PointerEvent } from 'react';
import { useReducedMotion, useSpring } from 'motion/react';

type CardActions = {
  advance: () => void;
  faceChanged: (back: boolean) => void;
};

type BoxActions = {
  toggle: (event: React.MouseEvent<HTMLButtonElement>) => void;
  draw: (distance: number) => void;
  inspect: () => void;
};

type Grip = {
  x: number;
  y: number;
  id: number;
  angle: number;
  time: number;
  width: number;
  lastX: number;
  lastTime: number;
  speed: number;
  handle: boolean;
  drawing: boolean;
};

/** A card rests on the nearest face. The box returns to its opening angle.
 * Measure the stationary hit area once, before any pointer-driven writes. */
export function useTurn(action: CardActions | BoxActions) {
  const card = 'advance' in action ? action : undefined;
  const box = 'toggle' in action ? action : undefined;
  const reduce = useReducedMotion();
  const yaw = useSpring(0, { stiffness: 170, damping: 21 });
  const pitch = useSpring(0, { stiffness: 210, damping: 25 });
  const rest = useRef(0);
  const start = useRef<Grip | null>(null);
  const moved = useRef(false);

  function settle(angle = rest.current) {
    start.current = null;
    rest.current = angle;
    if (reduce) yaw.jump(angle);
    else yaw.set(angle);
    pitch.set(0);
    card?.faceChanged(Math.abs(angle % 360) === 180);
  }

  function cancel() {
    if (start.current?.drawing) box?.draw(0);
    if (start.current) settle();
  }

  return {
    yaw,
    pitch,
    cancel,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = {
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          angle: yaw.get(),
          time: e.timeStamp,
          width: Math.min(e.currentTarget.offsetWidth, 480),
          lastX: e.clientX,
          lastTime: e.timeStamp,
          speed: 0,
          handle: !!box && !!(e.target as Element).closest('[data-draw]'),
          drawing: false,
        };
        moved.current = false;
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const p = start.current;
        if (!p && e.pointerType === 'mouse' && !reduce && !e.buttons) {
          const rect = e.currentTarget.getBoundingClientRect();
          yaw.set(rest.current + ((e.clientX - rect.left) / rect.width - 0.5) * 15);
          pitch.set((0.5 - (e.clientY - rect.top) / rect.height) * 12);
          return;
        }
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (!moved.current && Math.hypot(dx, dy) > 7) {
          moved.current = true;
          p.drawing = p.handle && -dy > Math.abs(dx);
        }
        if (reduce || !moved.current) return;
        if (p.drawing) {
          box?.draw(Math.max(0, -dy));
          return;
        }
        const dt = e.timeStamp - p.lastTime;
        if (dt > 0) {
          p.speed = (e.clientX - p.lastX) / dt;
          p.lastX = e.clientX;
          p.lastTime = e.timeStamp;
        }
        yaw.jump(p.angle + Math.max(-195, Math.min(195, (dx * 300) / p.width)));
        const limit = card ? 52 : 18;
        pitch.jump(Math.max(-limit, Math.min(limit, (-dy * limit) / 110)));
      },
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        const p = start.current;
        if (!p || p.id !== e.pointerId) return;
        if (p.drawing && box) {
          if (p.y - e.clientY > 40) box.inspect();
          box.draw(0);
          settle();
          return;
        }
        const swipe = e.timeStamp - p.time < 500 && p.y - e.clientY > Math.max(50, Math.abs(p.x - e.clientX) * 1.5);
        if (swipe && card) {
          moved.current = true;
          settle();
          card.advance();
        } else {
          // A short flick can finish the turn. Holding an angle still
          // always settles to the nearest face, regardless of how it got there.
          const coast = e.timeStamp - p.lastTime < 75 ? Math.max(-58, Math.min(58, p.speed * 55)) : 0;
          settle(card && moved.current && !reduce ? Math.round((yaw.get() + coast) / 180) * 180 : rest.current);
        }
      },
      onPointerLeave(e: PointerEvent<HTMLButtonElement>) {
        if (!start.current && e.pointerType === 'mouse') settle();
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        if (e.detail && moved.current) return;
        if (box) box.toggle(e);
        else settle(rest.current + (rest.current % 360 ? -180 : 180));
      },
    },
  };
}
