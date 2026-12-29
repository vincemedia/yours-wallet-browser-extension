'use client';

import Link from '@/link';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Empty states carry the bamboo rather than an icon in a grey circle.
 *
 * The third wallet owns almost nothing and the first run owns nothing at all,
 * so these screens are not an edge case here — they are a significant share of
 * what the app looks like, and they should be the most alive thing in it.
 */
export function EmptyState({
  title,
  body,
  action,
  children,
  className,
  compact = false,
}: {
  title: string;
  body?: string;
  action?: { label: string; href?: string; onClick?: () => void };
  /** Anything that belongs under the action — a second, richer way out. */
  children?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-[1.6rem] bg-surface px-6 text-center',
        compact ? 'py-10' : 'py-14',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-50"
        style={{
          background: 'radial-gradient(60% 100% at 50% 0%, rgba(52,211,153,0.22) 0%, rgba(1,1,1,0) 72%)',
        }}
      />
      <AnimatedMark
        className={compact ? 'h-11' : 'h-16'}
        cycle="4.4s"
        id={`empty-${title.replace(/\W+/g, '-').toLowerCase()}`}
        label=""
      />
      <h2 className="mt-5 text-lg font-bold text-balance">{title}</h2>
      {body ? <p className="mt-1.5 max-w-[26rem] text-sm text-balance text-muted-foreground">{body}</p> : null}
      {action ? (
        <div className="mt-5">
          {action.href ? (
            <Button variant="brand" size="xl" asChild>
              <Link href={action.href}>{action.label}</Link>
            </Button>
          ) : (
            <Button variant="brand" size="xl" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
