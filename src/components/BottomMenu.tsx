import { DeckAvatar } from '../components/DeckAvatar';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CloverIcon, CoinIcon, GridIcon, PandaIcon } from '@/components/shell/tab-icons';
import { useServiceContext } from '../hooks/useServiceContext';
import type { Theme } from '../theme.types';
import type { MenuItems } from '../contexts/BottomMenuContext';

export type BottomMenuProps = {
  selected: MenuItems | null;
  handleSelect: (item: MenuItems) => void;
  theme: Theme;
};

export function BottomMenu({ selected, handleSelect, theme }: BottomMenuProps) {
  const { chromeStorageService } = useServiceContext();
  const { account } = chromeStorageService.getCurrentAccountObject();
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    setCompact(false);
    let last = 0;
    const scroll = (e: Event) => {
      if (!(e.target instanceof HTMLElement) || e.target.clientHeight < 170) return;
      const y = e.target.scrollTop;
      if (Math.abs(y - last) > 6 || y < 5) {
        setCompact(y > 28 && y > last);
        last = y;
      }
    };
    document.addEventListener('scroll', scroll, true);
    return () => document.removeEventListener('scroll', scroll, true);
  }, [selected]);

  if (!account) return null;
  const tabs = [
    { id: 'catalog', label: 'Catalog', Icon: CloverIcon },
    { id: 'tools', label: 'Apps', Icon: PandaIcon },
    { id: 'ords', label: 'Collection', Icon: GridIcon },
    { id: 'bsv', label: 'Cash', Icon: CoinIcon },
    { id: 'decks', label: account.name || 'Decks', Icon: null },
  ] as const;
  return (
    <nav
      aria-label="Sections"
      className={
        'absolute bottom-2.5 z-[100] flex gap-1 border border-white/10 bg-[#181b1ee8] p-1 shadow-xl backdrop-blur-xl transition-all ' +
        (compact ? 'w-64 rounded-[1.4rem]' : 'w-[94%] rounded-[1.6rem]')
      }
    >
      {tabs.map(({ id, label, Icon }) => {
        if (id === 'ords' && !theme.settings.services.ordinals) return null;
        const active = (selected === 'settings' ? 'decks' : selected) === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => handleSelect(id)}
            aria-current={active ? 'page' : undefined}
            aria-label={label}
            className={
              'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[1.2rem] text-[10.5px] font-medium transition-all ' +
              (active ? 'text-white' : 'text-[#a5aebb] hover:text-white') +
              (compact ? ' h-10' : ' h-[52px]')
            }
          >
            {active && (
              <motion.span
                layoutId="live-tab-pill"
                className="absolute inset-0 rounded-[1.2rem] bg-[#193429]"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
            {Icon ? (
              <Icon
                active={active}
                className={'relative ' + (active ? 'text-brand-ink ' : '') + (compact ? 'size-5' : 'size-6')}
              />
            ) : (
              <DeckAvatar
                account={account}
                size={22}
                className={'ring-2 ' + (active ? 'ring-emerald-300' : 'ring-white/20')}
              />
            )}
            {!compact && <span className="relative w-full truncate leading-none">{label}</span>}
          </button>
        );
      })}
    </nav>
  );
}
