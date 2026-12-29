'use client';

import Link from '@/link';
import { Bell } from 'lucide-react';
import { Segmented } from '@/components/shell/segmented';
import { ScreenHeader } from '@/components/shell/screen';
import { ScanButton } from '@/components/shell/scan-button';
import { FindButton } from '@/components/shell/find-button';
import { Button } from '@/components/ui/button';
import { liveDrop } from '@/lib/data/launchpad';
import { useUnread } from '@/lib/use-inbox';
import { pendingTrades } from '@/lib/data/trades';
import { useAccount } from '@/lib/use-account';

/**
 * Everything about acquiring, under one tab.
 *
 * Four segments rather than four tabs: the bottom bar is already carrying the
 * account name and three sections, and a fifth item on a phone is a row of
 * abbreviations. The segment bar scrolls because "Launchpad" shortened is not
 * a word.
 */
export default function MarketLayout({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  const unread = useUnread(account.id);
  const trades = pendingTrades(account.id);

  return (
    <div className="flex min-h-dvh flex-col">
      <ScreenHeader
        large
        title="Catalog"
        eyebrow="Market"
        action={
          <>
            <FindButton />
            <ScanButton />
            <Button variant="secondary" size="icon-xl" className="relative" asChild>
              <Link href="/notifications" aria-label="Notifications">
                {/* On the button's outside corner rather than floating inside
                  it. Anchored to the icon it sat seven pixels in from the
                  edge, which reads as a sticker somebody put on the glyph; and
                  the outside corner is where anybody looks for an unread
                  count. */}
                <Bell className="size-[1.1rem]" />
                {unread > 0 ? (
                  <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-brand text-[0.58rem] font-bold text-primary-foreground tabular-nums ring-2 ring-background">
                    {unread > 9 ? '9+' : unread}
                  </span>
                ) : null}
              </Link>
            </Button>
          </>
        }
      />
      <div className="sticky top-0 z-30 bg-background/85 pb-2 backdrop-blur-xl">
        <Segmented
          segments={[
            { href: '/market', label: 'Catalog' },
            { href: '/market/buy', label: 'Marketplace' },
            { href: '/market/launchpad', label: 'Launchpad', badge: liveDrop.state === 'live' ? 1 : 0 },
            { href: '/market/trades', label: 'Trades', badge: trades },
            { href: '/market/activity', label: 'Activity' },
          ]}
        />
      </div>
      <main className="flex-1 pb-[7.5rem]">{children}</main>
    </div>
  );
}
