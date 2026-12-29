'use client';

import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { ArrowLeft, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * App-wide bottom sheet: slides up from the bottom edge, capped to a
 * sensible width on desktop and almost the full viewport height on mobile.
 * The body scrolls vertically whenever content overflows.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  fullScreen = false,
  autoFocus = false,
  children,
  className,
  bodyClassName,
  onBack,
  action,
  hideHeader = false,
  flushTop = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** One line under the title, in the fixed header. */
  description?: React.ReactNode;
  /** Cover the whole viewport (no top gap, square corners); the body scrolls. */
  fullScreen?: boolean;
  /** Focus the first field on open (pops the keyboard on mobile). vaul
   *  lifts the sheet above the keyboard so the rest stays reachable. */
  autoFocus?: boolean;
  children: React.ReactNode;
  /** Extra classes on the sheet itself (e.g. h-[92dvh] for full-height flows). */
  className?: string;
  bodyClassName?: string;
  /** Shows the round back button left of the title (a step inside the sheet). */
  onBack?: () => void;
  /** A button right of the title, e.g. archive. */
  action?: React.ReactNode;
  /** No header row: the title is kept for screen readers only. */
  hideHeader?: boolean;
  /** The body starts at the very top edge, corners and all — for a sheet that
   *  opens on artwork. The drag handle floats over it instead of above it,
   *  because the body scrolls and a negative margin cannot climb out of that. */
  flushTop?: boolean;
}) {
  // full-screen sheets can't be dragged away easily, so they get an X
  const right =
    action ??
    (fullScreen ? (
      <Button
        variant="secondary"
        size="icon"
        className="rounded-full"
        aria-label="Close"
        onClick={() => onOpenChange(false)}
      >
        <X className="size-4" />
      </Button>
    ) : undefined);

  return (
    <Drawer open={open} onOpenChange={onOpenChange} autoFocus={autoFocus} repositionInputs>
      <DrawerContent
        data-flush={flushTop || undefined}
        className={cn(
          'mx-auto w-full bg-popover sm:max-w-md',
          fullScreen
            ? 'data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:h-dvh data-[vaul-drawer-direction=bottom]:max-h-dvh data-[vaul-drawer-direction=bottom]:rounded-none pt-[env(safe-area-inset-top)]'
            : 'data-[vaul-drawer-direction=bottom]:mt-6 data-[vaul-drawer-direction=bottom]:max-h-[92dvh] data-[vaul-drawer-direction=bottom]:rounded-t-3xl',
          className,
        )}
      >
        {hideHeader ? (
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
        ) : (
          <DrawerHeader className="pb-2 pt-2">
            {onBack || right ? (
              // equal side columns keep the title centred; a long title
              // takes what's left and ends in an ellipsis
              <div className="grid grid-cols-[1fr_minmax(0,max-content)_1fr] items-center gap-2">
                <span className="flex justify-start">
                  {onBack && (
                    <Button variant="secondary" size="icon" className="rounded-full" aria-label="Back" onClick={onBack}>
                      <ArrowLeft className="size-4" />
                    </Button>
                  )}
                </span>
                <DrawerTitle className="truncate text-center text-lg font-bold">{title}</DrawerTitle>
                <span className="flex justify-end gap-2">{right}</span>
              </div>
            ) : (
              <DrawerTitle className="text-lg font-bold">{title}</DrawerTitle>
            )}
            {description && <DrawerDescription className="text-balance text-xs">{description}</DrawerDescription>}
          </DrawerHeader>
        )}
        <div
          className={cn(
            // pt-1/px keep focus rings from clipping; generous bottom padding
            // plus the safe-area inset so content never kisses the edge
            'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-1 pb-[max(2.5rem,env(safe-area-inset-bottom))]',
            bodyClassName,
          )}
        >
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
