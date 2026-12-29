'use client';

import Image from '@/image';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { cn } from '@/lib/utils';

/**
 * The camera, as a picture of one.
 *
 * Shared by both scanners, because they are the same camera doing different
 * jobs and a second visual language for a second kind of code would be two
 * scanners to learn. The feed is a still: a real `getUserMedia` stream that
 * fails on the desktop this is demonstrated on is worse than an honest
 * photograph.
 *
 * The reticle is four corner brackets drawn as four elements. It used to be
 * one bordered box with a clip path cutting the corners out, which is the
 * same idea in one element and got the polygon inside out: what survived the
 * clip was four short segments at the midpoints of the sides, which reads as a
 * broken border rather than as a frame to aim with.
 */
export function Scanner({
  scanning,
  label,
  markId,
  onScan,
  children,
  className,
}: {
  scanning: boolean;
  /** What is under the brackets while it waits. */
  label: React.ReactNode;
  /** Unique per screen: the mark's gradients are id-based. */
  markId: string;
  /** Tapping the frame scans. Omitted where buttons under it do that job. */
  onScan?: () => void;
  /** Anything that sits over the feed, under the reticle. */
  children?: React.ReactNode;
  className?: string;
}) {
  const body = (
    <>
      <Image
        src="/images/camera-feed.jpg"
        alt=""
        fill
        sizes="(max-width: 448px) 100vw, 416px"
        className="object-cover opacity-80"
        priority
      />
      {children}

      {/* Four brackets, one per corner. */}
      <span aria-hidden className="absolute inset-[16%]">
        {(
          [
            'top-0 left-0 rounded-tl-xl border-t-[3px] border-l-[3px]',
            'top-0 right-0 rounded-tr-xl border-t-[3px] border-r-[3px]',
            'bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]',
            'bottom-0 right-0 rounded-br-xl border-b-[3px] border-r-[3px]',
          ] as const
        ).map((corner) => (
          <span
            key={corner}
            className={cn(
              'absolute size-9 border-white/80 transition-colors duration-[var(--dur-base)]',
              corner,
              scanning && 'border-brand',
            )}
          />
        ))}
      </span>

      {scanning ? (
        <>
          <span
            aria-hidden
            className="absolute inset-x-[16%] h-0.5 bg-brand shadow-[0_0_24px_6px_var(--brand-mint)]"
            style={{ animation: 'scan-sweep 1.4s var(--ease-in-out-soft) infinite' }}
          />
          <span className="absolute inset-x-0 bottom-6 flex justify-center">
            <AnimatedMark className="h-10" cycle="1.4s" id={markId} label="Scanning" />
          </span>
        </>
      ) : (
        <span className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-1.5 px-6 text-center text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]">
          {label}
        </span>
      )}
    </>
  );

  const shell = cn('relative aspect-[4/5] w-full overflow-hidden rounded-[1.6rem] bg-black', className);

  if (!onScan) {
    return <div className={shell}>{body}</div>;
  }

  return (
    <button
      type="button"
      onClick={onScan}
      disabled={scanning}
      aria-label="Scan a code"
      className={cn(
        shell,
        'transition-transform duration-[var(--dur-quick)] ease-[var(--ease-out-soft)] active:scale-[0.995]',
      )}
    >
      {body}
    </button>
  );
}
