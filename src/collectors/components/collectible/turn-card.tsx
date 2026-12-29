'use client';

import { useState } from 'react';
import Image from '@/image';
import { motion, useTransform } from 'motion/react';
import { CollectionBack } from './collection-back';
import { useCardZoom } from './use-card-zoom';
import styles from './turn-card.module.css';
import { edgeFor, foilFor } from '@/components/collectible/holo-card';
import { haptic } from '@/lib/haptic';
import { useTurn } from '@/components/use-turn';
import type { DeckArt } from '../accounts/deck-viewer';

/** The parent supplies the artwork's aspect ratio and the space to turn it. */
export function TurnCard({
  item,
  behind = [],
  remaining = 1,
  enabled = true,
  next,
}: {
  item: DeckArt;
  behind?: DeckArt[];
  remaining?: number;
  enabled?: boolean;
  next: () => void;
}) {
  const [back, setBack] = useState(false);
  const {
    yaw: turn,
    pitch,
    handlers,
    cancel,
  } = useTurn({
    advance: next,
    faceChanged: (flipped) => {
      if (back !== flipped) {
        haptic();
        setBack(flipped);
      }
    },
  });
  const zoom = useCardZoom(cancel);
  const light = useTransform(() => {
    const angle = turn.get() - pitch.get() * 0.66;
    return (Math.asin(Math.sin((angle * Math.PI) / 180)) * 180) / Math.PI;
  });
  const shadowX = useTransform(() => -Math.sin((turn.get() * Math.PI) / 180) * 22);
  const shadowWidth = useTransform(() => 1 - Math.abs(Math.sin((turn.get() * Math.PI) / 180)) * 0.72);
  const edge = edgeFor(item.rarityLabel);
  const side = useTransform(turn, (angle) => angle + 90);
  const shine = useTransform(light, [-90, 0, 90], ['59%', '0%', '-59%']);
  const pull = useTransform(pitch, [-52, 0, 52], [12, 0, -12]);
  const foil = foilFor(item.rarityLabel);
  const shineOpacity = useTransform(light, (angle) => Math.abs(Math.sin((angle * Math.PI) / 180)) * (0.2 + foil * 0.4));
  // Also select the visible side explicitly for software WebKit, where
  // backface-visibility can show the mirrored reverse over the artwork.
  const showBack = useTransform(turn, (angle) => (Math.cos((angle * Math.PI) / 180) < 0 ? 1 : 0));
  const showFront = useTransform(showBack, (visible) => 1 - visible);
  return (
    <motion.button
      ref={zoom.target}
      type="button"
      disabled={!enabled}
      aria-label={zoom.enlarged ? 'Reset zoom' : back ? 'Show card front' : 'Show card back'}
      style={{ zIndex: remaining }}
      data-zoomed={zoom.enlarged || undefined}
      className="absolute inset-0 touch-none cursor-grab select-none active:cursor-grabbing"
      {...handlers}
      onPointerDown={(e) => {
        if (!zoom.down(e)) handlers.onPointerDown(e);
      }}
      onPointerMove={(e) => {
        if (!zoom.move(e)) handlers.onPointerMove(e);
      }}
      onPointerUp={(e) => {
        if (!zoom.end(e)) handlers.onPointerUp(e);
      }}
      onPointerCancel={(e) => {
        zoom.end(e);
        cancel();
      }}
      onLostPointerCapture={(e) => {
        zoom.end(e);
        cancel();
      }}
      onClick={(e) => {
        if (!e.detail && zoom.enlarged) zoom.reset();
        else if (!e.detail || !zoom.consumeClick()) handlers.onClick(e);
      }}
      initial={false}
      exit={{ y: '-88%', rotate: -10, opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.4, 0, 0.8, 0.5] }}
    >
      <motion.span
        aria-hidden
        className="absolute inset-x-[8%] -bottom-[4%] h-[4%] rounded-[50%] bg-black/60 blur-lg"
        style={{ x: shadowX, scaleX: shadowWidth }}
      />
      <motion.span
        className="absolute inset-0 [perspective:1050px]"
        style={{ scale: zoom.scale, x: zoom.x, y: zoom.y }}
      >
        {/* Give the cut edge thickness even when the face turns edge-on. */}
        <motion.span
          aria-hidden
          className="absolute inset-y-[2%] left-1/2 w-[4px] -translate-x-1/2 rounded-full"
          style={{
            rotateY: side,
            rotateX: pitch,
            background: `linear-gradient(90deg, ${edge}, #fffae9 35%, #817a6c 60%, ${edge})`,
          }}
        />
        <motion.span className="absolute inset-0 rounded-[5%]" style={{ rotateY: turn, rotateX: pitch }}>
          <motion.span className="absolute inset-0" style={{ opacity: showFront }}>
            {behind.map((card, n) => (
              <motion.span
                key={card.id}
                className="absolute inset-0 overflow-hidden rounded-[5%] bg-[#35353a] shadow-md ring-1 ring-white/30"
                initial={false}
                animate={{
                  rotate: enabled ? 0 : (2 - n) * 1.4,
                  x: enabled ? 0 : (2 - n) * 5,
                  y: enabled ? 0 : -(2 - n) * 3,
                }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src={card.image}
                  alt=""
                  fill
                  sizes="(max-width: 600px) 90vw, 640px"
                  loading="eager"
                  draggable={false}
                  className="object-contain brightness-75"
                />
              </motion.span>
            ))}
            <span
              className="absolute inset-0 overflow-hidden rounded-[5%] bg-[#16161a] shadow-2xl"
              style={{
                boxShadow: `0 1px 0 ${edge}, 0 2px 0 #e3dbcc, 0 3px 0 #594f48, 0 20px 36px -14px #000a`,
              }}
            >
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 600px) 90vw, 640px"
                loading="eager"
                draggable={false}
                className="object-contain"
              />
              <motion.span className={styles.ink} style={{ opacity: shineOpacity }}>
                <motion.span className={styles.spectrum} style={{ x: shine, y: pull }} />
              </motion.span>
              <motion.span className={styles.rim} style={{ opacity: shineOpacity }}>
                <motion.span className={styles.spectrum} style={{ x: shine }} />
              </motion.span>
            </span>
          </motion.span>
          <motion.span className="absolute inset-0 rounded-[5%]" style={{ opacity: showBack }}>
            <CollectionBack item={item} />
          </motion.span>
          <motion.span
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[5%]"
            style={{ opacity: shineOpacity }}
          >
            <motion.span
              className="absolute inset-y-0 -inset-x-[45%] bg-[linear-gradient(112deg,transparent_42%,#fff5_48%,transparent_56%)]"
              style={{ x: shine }}
            />
          </motion.span>
        </motion.span>
      </motion.span>
    </motion.button>
  );
}
