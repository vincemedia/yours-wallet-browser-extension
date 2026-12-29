'use client';

import Link from '@/link';
import { usePathname } from '@/navigation';
import { motion } from 'motion/react';
import { CloverIcon, CoinIcon, GridIcon, PandaIcon } from '@/components/shell/tab-icons';
import { AccountAvatar } from '@/components/avatar';
import { isVisibleInPhase } from '@/lib/phase';
import { usePhaseStore } from '@/lib/stores/phase-store';
import { useAccount } from '@/lib/use-account';
import { useScrolledDown } from '@/lib/use-scroll-direction';
import { cn } from '@/lib/utils';

/**
 * The inset rounded bar.
 *
 * It floats clear of the bottom edge rather than sitting on it, which is what
 * the collecting apps this is modelled on do — content runs underneath, and the
 * bar reads as an object on top of the app instead of a border around it.
 *
 * The active pill is one element that moves between tabs rather than four that
 * blink on and off. That is the difference between a bar with something in it
 * and four buttons that happen to be adjacent, and it costs one shared layout
 * id.
 *
 * The last tab is labelled with the active account's name rather than
 * "Decks", because which wallet you are looking at is the most consequential
 * piece of state in the app and it should never be one tap away from unknown.
 *
 * On the way down the bar folds to its icons and gives the artwork back the
 * height; on the way up the labels return. The labels stay in the document
 * while they are folded away, so the tabs keep their names for anything that
 * reads the page rather than looks at it.
 */

const TABS = [
  {
    href: '/market',
    label: 'Catalog',
    icon: CloverIcon,
    match: /^\/market/,
    feature: 'explore',
  },
  {
    href: '/community',
    label: 'Community',
    icon: PandaIcon,
    match: /^\/community/,
    feature: 'community',
  },
  {
    href: '/collection',
    label: 'Collection',
    icon: GridIcon,
    match: /^\/(collection|folder|collectible)/,
    feature: 'collection',
  },
  {
    href: '/coins',
    label: 'Cash',
    icon: CoinIcon,
    match: /^\/(coins|send|receive|scan)/,
    feature: 'send',
  },
] as const;

export function TabBar() {
  const pathname = usePathname();
  const phase = usePhaseStore((s) => s.phase);
  const account = useAccount();
  const compact = useScrolledDown();

  // A tab for a release this is not pretending to be is a tab that opens a
  // screen saying the feature is not here yet, which demonstrates nothing.
  const items = [
    ...TABS.filter((t) => isVisibleInPhase(t.feature, phase)).map((t) => ({
      ...t,
      active: t.match.test(pathname),
    })),
    {
      href: '/decks',
      label: account.name,
      icon: null,
      active: /^\/(decks|settings|notifications)/.test(pathname),
    },
  ];

  return (
    <nav
      aria-label="Sections"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <div
        className={cn(
          'pointer-events-auto flex w-full items-center gap-1 border border-white/5 bg-surface-raised/85 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.65)] backdrop-blur-2xl',
          'transition-[max-width,padding,border-radius] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
          // Folded, it is five icons and should be five icons wide, floating
          // in the middle rather than spanning a width it no longer needs. Two
          // lengths rather than `w-auto`, because a browser cannot interpolate
          // towards a width it has to measure, and the jump is the thing that
          // read as abrupt.
          compact ? 'max-w-[17.5rem] rounded-[1.35rem] p-1' : 'max-w-md rounded-[1.6rem] p-1.5',
        )}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              aria-label={item.label}
              className={cn(
                'relative flex min-w-0 flex-1 flex-col items-center rounded-[1.15rem] px-0.5 text-[0.625rem] font-medium',
                'transition-[color,padding] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
                compact ? 'py-1.5' : 'py-2',
                item.active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.active ? (
                <motion.span
                  aria-hidden
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-[1.15rem] bg-accent"
                  transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.7 }}
                />
              ) : null}
              <span
                className={cn(
                  'relative flex items-center justify-center transition-[height] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
                  compact ? 'h-6' : 'h-7',
                )}
              >
                {Icon ? (
                  // Not keyed on active any more. Tearing the icon down and
                  // building it again restarted the trace, which was the point,
                  // but it also meant the tab being left behind was replaced
                  // rather than changed: its ink vanished in a single frame
                  // while the one arriving took three quarters of a second.
                  // The trace restarts on its own, because the class carrying
                  // the animation is added when the tab becomes the one you
                  // are on.
                  <Icon
                    active={item.active}
                    className={cn(
                      // Folded, four icons have to fit the pill. Unfolded
                      // there is height going spare above the label, and the
                      // glyph takes it.
                      'transition-[width,height] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
                      compact ? 'size-[1.15rem]' : 'size-[1.6rem]',
                      item.active && 'text-brand-ink',
                    )}
                  />
                ) : (
                  <AccountAvatar
                    account={account}
                    size={22}
                    className={cn(
                      'ring-2 transition-colors',
                      item.active ? 'ring-[var(--brand-mint)]' : 'ring-transparent',
                    )}
                  />
                )}
              </span>
              <span
                className={cn(
                  'relative block w-full overflow-hidden text-center leading-none text-ellipsis whitespace-nowrap',
                  'transition-[max-height,opacity,margin] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
                  compact ? 'mt-0 max-h-0 opacity-0' : 'mt-1 max-h-4 opacity-100',
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
