import { cn } from '@/lib/utils';

/**
 * The verified badge, in the brand.
 *
 * The same scalloped shape Lucide draws, filled with the call-to-action
 * gradient and the tick knocked out in white. Stroked, it read as a sticker
 * somebody forgot to fill in, sitting next to a name set in display weight —
 * and this is one of the few places the green is allowed to be solid, because
 * it is the one mark on the page making a claim.
 */
export function VerifiedMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-5 shrink-0', className)} role="img" aria-label="Verified">
      <defs>
        {/* The call-to-action gradient, by its own tokens rather than a second
            set of hex values that can drift from --brand-gradient. */}
        <linearGradient id="verified-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-lime)" />
          <stop offset="0.46" stopColor="var(--brand-mint)" />
          <stop offset="1" stopColor="var(--brand-emerald)" />
        </linearGradient>
      </defs>
      <path
        fill="url(#verified-fill)"
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
      />
      <path
        d="m9 12 2 2 4-4"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
