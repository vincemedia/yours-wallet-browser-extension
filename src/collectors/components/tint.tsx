'use client';

import { useTheme } from '@/theme';
import { useMemo } from 'react';
import { useMounted } from '@/lib/use-mounted';
import { deriveTint, tintVars, type TintPalette } from '@/lib/tint';
import { cn } from '@/lib/utils';

/**
 * Hands a subtree over to a collectible's own colours.
 *
 * The palette is derived from stops baked in at build time, so there is no
 * flash of neutral before the colour arrives and no canvas work on the main
 * thread while a grid is scrolling. The light/dark decision is the app's, not
 * the image's — see lib/tint.ts for why.
 */

export function useTintMode(): 'dark' | 'light' {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  // Before hydration there is no resolved theme; dark is the shipped face, so
  // assuming it avoids a one-frame flip on the most common path.
  if (!mounted) return 'dark';
  return resolvedTheme === 'light' ? 'light' : 'dark';
}

export function useTint(stops: string[] | undefined, intensity = 1): TintPalette {
  const mode = useTintMode();
  return useMemo(() => deriveTint(stops ?? [], { mode, intensity }), [stops, mode, intensity]);
}

export function Tint({
  stops,
  intensity = 1,
  as: Tag = 'div',
  className,
  style,
  children,
  /** Paint the derived ground on this element as well as exposing the tokens. */
  paint = false,
}: {
  stops: string[] | undefined;
  intensity?: number;
  as?: 'div' | 'section' | 'article' | 'header' | 'main';
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  paint?: boolean;
}) {
  const palette = useTint(stops, intensity);
  return (
    <Tag
      className={cn(paint && 'bg-[var(--tint-bg)] text-[var(--tint-foreground)]', className)}
      style={{ ...tintVars(palette), ...style } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

/**
 * The bloom behind a hero image: the item's colour at the top of the screen,
 * fading into the app's own ground before the content starts. This is the whole
 * trick — most of the character comes from a wash nobody consciously notices.
 */
export function TintWash({ className, height = '62vh' }: { className?: string; height?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-x-0 top-0 -z-10', className)}
      style={{ height, backgroundImage: 'var(--tint-hero)' }}
    />
  );
}
