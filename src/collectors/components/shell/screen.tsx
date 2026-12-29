'use client';

import Link from '@/link';
import { useRouter } from '@/navigation';
import { ChevronDown, ChevronLeft, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * The standard page scaffold.
 *
 * Two jobs: keep the last row of content clear of the floating tab bar, and
 * give every screen the same header geometry — a centred title with equal side
 * columns, so a long title shortens rather than shoving the actions around.
 */

export function Screen({
  children,
  className,
  /** Content that sits above the scroll, under the header (search, pills). */
  sticky,
  /**
   * For the screens whose last row is not content — a thread with a composer
   * pinned under it needs `main` to be a column that fills the viewport, and
   * brings its own bottom padding.
   */
  bodyClassName,
  ...header
}: ScreenHeaderProps & {
  children: React.ReactNode;
  className?: string;
  sticky?: React.ReactNode;
  bodyClassName?: string;
}) {
  return (
    <div className={cn('flex min-h-dvh flex-col', className)}>
      <ScreenHeader {...header} />
      {sticky ? (
        // Padded on both sides, not just the bottom: the header above ends on
        // a tight 8px and a search field butted up against a title reads as
        // one crowded block rather than two things.
        <div className="sticky top-0 z-30 bg-background/85 pt-2.5 pb-2 backdrop-blur-xl">{sticky}</div>
      ) : null}
      <main className={cn('flex-1 pb-[7.5rem]', bodyClassName)}>{children}</main>
    </div>
  );
}

interface ScreenHeaderProps {
  title?: React.ReactNode;
  /** Small line above the title — the collection a card belongs to, say. */
  eyebrow?: React.ReactNode;
  /**
   * Shows a round back button. `true` goes back through history, a string is
   * an href, and `{ fallback }` goes back where there is somewhere to go back
   * to and to the href where there is not.
   *
   * The third shape is for a screen that is usually reached from one of
   * several places and is sometimes opened cold from a link: a fixed href
   * sends somebody who arrived from Explore into their own collection, and a
   * bare history pop on a fresh tab leaves the app entirely.
   */
  back?: boolean | string | { fallback: string };
  /** Closes rather than goes back: an X, for screens that read as a card. */
  close?: boolean;
  action?: React.ReactNode;
  /** Large left-aligned title instead of the centred bar. */
  large?: boolean;
  /** Header floats over the content rather than taking space above it. */
  floating?: boolean;
  /**
   * Makes the title itself a button. For a screen whose subject has more to
   * say than one clipped line — the set behind a collection, say — the title
   * is already where somebody looks to find out what they are looking at.
   */
  onTitleClick?: () => void;
}

export function ScreenHeader({
  title,
  eyebrow,
  back,
  close = false,
  action,
  large = false,
  floating = false,
  onTitleClick,
}: ScreenHeaderProps) {
  const router = useRouter();

  const Icon = close ? X : ChevronLeft;
  const label = close ? 'Close' : 'Back';
  const fallback = typeof back === 'object' ? back.fallback : null;
  const backButton = back ? (
    typeof back === 'string' ? (
      <Button variant="secondary" size="icon-xl" className="backdrop-blur-xl" asChild>
        <Link href={back} aria-label={label}>
          <Icon className="size-5" />
        </Link>
      </Button>
    ) : (
      <Button
        variant="secondary"
        size="icon-xl"
        className="backdrop-blur-xl"
        aria-label={label}
        onClick={() => {
          // One entry in the history is the entry we are on, which means
          // nothing was navigated to get here and `back()` would leave.
          if (fallback && window.history.length <= 1) router.push(fallback);
          else router.back();
        }}
      >
        <Icon className="size-5" />
      </Button>
    )
  ) : null;

  if (large) {
    return (
      <header
        className={cn(
          'flex items-end justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3',
          floating && 'absolute inset-x-0 top-0 z-30',
        )}
      >
        <div className="min-w-0">
          {eyebrow ? <p className="mb-0.5 text-xs font-medium text-muted-foreground">{eyebrow}</p> : null}
          <h1 className="text-display text-[1.75rem] leading-none">{title}</h1>
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </header>
    );
  }

  return (
    <header
      className={cn(
        'grid grid-cols-[1fr_minmax(0,max-content)_1fr] items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2',
        floating && 'absolute inset-x-0 top-0 z-30',
      )}
    >
      <span className="flex justify-start">{backButton}</span>
      <div className="min-w-0 text-center">
        {eyebrow ? <p className="truncate text-[0.68rem] font-medium text-muted-foreground">{eyebrow}</p> : null}
        {title ? (
          onTitleClick ? (
            <button
              type="button"
              onClick={onTitleClick}
              className="flex w-full min-w-0 items-center justify-center gap-1 transition-opacity hover:opacity-75"
            >
              <h1 className="truncate text-base leading-tight font-bold">{title}</h1>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          ) : (
            <h1 className="truncate text-base leading-tight font-bold">{title}</h1>
          )
        ) : null}
      </div>
      <span className="flex justify-end gap-2">{action}</span>
    </header>
  );
}
