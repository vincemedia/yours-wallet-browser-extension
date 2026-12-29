'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { cn } from '@/lib/utils';

/**
 * A real QR, not a decorative one.
 *
 * The addresses in this prototype are not funded, but a code that scans is the
 * difference between a screen you can hold up at a demo and a picture of one.
 * High error correction so the mark in the middle does not break it.
 */
export function QrCode({ value, className, size = 320 }: { value: string; className?: string; size?: number }) {
  const [code, setCode] = useState<{ path: string; box: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 0,
      width: size,
    })
      .then((svg) => {
        if (cancelled) return;
        // The library returns a whole document. We lift out the module path and
        // the grid size so the code can sit inside our own svg and take our
        // colour — it draws the modules as a stroked path, not a filled one,
        // and the viewBox depends on how much data went in.
        const path = svg.match(/<path stroke="#000000" d="([^"]+)"/)?.[1];
        const box = svg.match(/viewBox="([^"]+)"/)?.[1];
        setCode(path && box ? { path, box } : null);
      })
      .catch(() => setCode(null));
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div className={cn('relative aspect-square', className)}>
      {code ? (
        <svg viewBox={code.box} className="size-full" shapeRendering="crispEdges" role="img" aria-label="QR code">
          <path d={code.path} stroke="#010101" strokeWidth={1} />
        </svg>
      ) : (
        <div className="size-full animate-pulse rounded-xl bg-black/5" />
      )}
      {/* A disc, not a rounded square: the code's own modules are squares
          and a square punched out of them reads as a missing corner. Black,
          so the mark sits in a hole in the code rather than on a sticker over
          it, and growing, because this is a screen you hold still and look at. */}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-[26%] items-center justify-center rounded-full bg-black">
          <AnimatedMark className="h-[58%] w-auto" id="qr-mark" cycle="4.6s" label="Yours" />
        </span>
      </span>
    </div>
  );
}
