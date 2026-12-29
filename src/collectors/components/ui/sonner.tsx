'use client';

import { useTheme } from '@/theme';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon, Loader2Icon } from 'lucide-react';

/**
 * The house toast.
 *
 * A handful of moments earn a drawing — a trade with both piles in it, a
 * picture swapped, a card claimed — and those are `toast.custom`. The other
 * sixty are a sentence, and a sentence should still look like it came from
 * this app rather than from the library's defaults.
 *
 * So the default is given the same body as the drawn ones: a raised card with
 * a hairline, the deep shadow everything floating here wears, and the status
 * as a filled brand disc rather than a stroked glyph in a line of text. One
 * change rather than sixty rewrites, which is also why they cannot drift
 * apart again.
 */
const badge = 'grid size-7 shrink-0 place-items-center rounded-full text-primary-foreground toast-pop';

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      icons={{
        success: (
          <span className={`${badge} bg-brand`}>
            <CheckIcon className="size-4" strokeWidth={3} />
          </span>
        ),
        info: (
          <span className={`${badge} bg-secondary text-foreground`}>
            <InfoIcon className="size-4" />
          </span>
        ),
        warning: (
          <span className={`${badge} bg-[var(--brand-gold,#E0A52E)] text-black`}>
            <TriangleAlertIcon className="size-4" />
          </span>
        ),
        error: (
          <span className={`${badge} bg-destructive`}>
            <XIcon className="size-4" strokeWidth={3} />
          </span>
        ),
        loading: (
          <span className={`${badge} bg-secondary text-foreground`}>
            <Loader2Icon className="size-4 animate-spin" />
          </span>
        ),
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      toastOptions={{
        // The look lives in globals.css, on sonner's own selector. Utilities
        // here lose to `[data-sonner-toast][data-styled="true"]` on
        // specificity, and the important modifier needed to beat it is a
        // fight with a stylesheet rather than a style.
        classNames: { toast: 'cn-toast', description: 'text-pretty' },
      }}
      {...props}
    />
  );
};

export { Toaster };
