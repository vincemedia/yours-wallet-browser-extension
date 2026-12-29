'use client';

import { useEffect, useState } from 'react';
import Image from '@/image';
import { useRouter } from '@/navigation';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  Eye,
  FolderOpen,
  HandCoins,
  History,
  KeyRound,
  Layers,
  type LucideIcon,
  MessagesSquare,
  QrCode,
  Settings,
  Target,
  Wallet,
} from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { collections, getCollectible } from '@/lib/data/collections';
import { traders } from '@/lib/data/market';
import { useApp, useDeckFolders } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { useFinder } from '@/lib/use-finder';
import type { Collectible } from '@/lib/types';

/**
 * Find anything.
 *
 * The app could search the catalogue — what exists in the world — and nowhere
 * could it search what you actually have. In a deck holding a hundred and
 * twenty-seven collectibles across ten sets, the card you are thinking of is
 * reachable only by remembering which set it was in and scrolling. Folders,
 * people, decks and half the screens had no search at all.
 *
 * So: one palette over the whole wallet, mounted once in the shell, opened
 * with the magnifier in any header or with the keyboard anywhere. Cards first,
 * because a collector thinking of a name is thinking of a card.
 *
 * Filtering is done here rather than by cmdk. Handing it eleven hundred
 * catalogue items and a hundred and twenty-seven holdings means eleven hundred
 * rows in the DOM for it to score; six of each is what a palette can show
 * anyway, so the cut happens before anything is rendered.
 */

/** What a group will show at most. Past this, keep typing. */
const SHOWN = { items: 6, sets: 4, folders: 3, decks: 3, people: 4, go: 5 };

interface Destination {
  label: string;
  hint: string;
  href: string;
  icon: LucideIcon;
  /** Extra words that should find it. */
  also?: string;
}

const GO: Destination[] = [
  { label: 'Receive', hint: 'Code, link and key', href: '/receive', icon: QrCode, also: 'qr address' },
  { label: 'Send', hint: 'Cash or a collectible', href: '/send', icon: ArrowUpRight, also: 'transfer pay' },
  {
    label: 'Activity',
    hint: 'Everything this deck has done',
    href: '/activity',
    icon: History,
    also: 'history feed ledger movements',
  },
  {
    label: 'Conversations',
    hint: 'Threads with other collectors',
    href: '/community',
    icon: MessagesSquare,
    also: 'chat message dm inbox talk',
  },
  { label: 'Offers on your cards', hint: 'What people have bid', href: '/offers', icon: HandCoins, also: 'bids sell' },
  { label: 'Want list', hint: 'Standing wants and ceilings', href: '/wants', icon: Target, also: 'watch' },
  {
    label: 'Swap coins',
    hint: 'One coin for another',
    href: '/coins/swap',
    icon: ArrowLeftRight,
    also: 'exchange dex',
  },
  { label: 'Your showcase', hint: 'What a stranger sees', href: '/u/me', icon: Eye, also: 'profile public' },
  {
    label: 'Keys and backup',
    hint: 'The twelve words',
    href: '/settings/backups',
    icon: KeyRound,
    also: 'seed phrase recovery',
  },
  { label: 'Restore a deck', hint: 'Twelve words back in', href: '/restore', icon: Wallet, also: 'import' },
  {
    label: 'Export for the books',
    hint: 'Movements and cost basis',
    href: '/settings',
    icon: Banknote,
    also: 'tax csv pdf accounting',
  },
  { label: 'Settings', hint: 'Everything else', href: '/settings', icon: Settings, also: 'preferences' },
];

const norm = (s: string) => s.toLowerCase().trim();

/** Everything about a card somebody might type. */
function haystack(item: Collectible): string {
  return norm(
    [
      item.name,
      item.shortName,
      item.rarityLabel ?? '',
      item.mintNumber ?? '',
      ...item.traits.map((t) => `${t.name} ${t.value}`),
    ].join(' '),
  );
}

export function Finder() {
  const router = useRouter();
  const open = useFinder((s) => s.open);
  const setOpen = useFinder((s) => s.setOpen);

  const account = useAccount();
  const decks = useLiveAccounts();
  const folders = useDeckFolders();
  const setAccount = useApp((s) => s.setAccount);
  // Cleared on the way out rather than on the way in, so reopening is a fresh
  // search — which is what every palette anybody has used does.
  const [query, setQuery] = useState('');

  function close() {
    setOpen(false);
    setQuery('');
  }

  // The keyboard, from anywhere in the shell. A palette with no shortcut is a
  // button, and a button is what the headers already have.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      setOpen(!useFinder.getState().open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  const q = norm(query);
  const owned = [...account.ownedIds].map(getCollectible).filter(Boolean) as Collectible[];

  const items = q ? owned.filter((i) => haystack(i).includes(q)).slice(0, SHOWN.items) : [];
  const sets = q
    ? collections.filter((c) => norm(`${c.name} ${c.category} ${c.app ?? ''}`).includes(q)).slice(0, SHOWN.sets)
    : [];
  const shelves = q ? folders.filter((f) => norm(f.name).includes(q)).slice(0, SHOWN.folders) : [];
  const people = q ? traders.filter((t) => norm(`${t.name} ${t.handle}`).includes(q)).slice(0, SHOWN.people) : [];
  // Decks and destinations show before anything is typed: a palette that is
  // blank until you guess at it teaches you nothing about what it holds.
  const wallets = (q ? decks.filter((d) => norm(`${d.name} ${d.handle}`).includes(q)) : decks).slice(0, SHOWN.decks);
  const going = (q ? GO.filter((d) => norm(`${d.label} ${d.hint} ${d.also ?? ''}`).includes(q)) : GO).slice(
    0,
    SHOWN.go,
  );

  function go(href: string) {
    close();
    router.push(href);
  }

  const me = account.handle.split('@')[0];

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent
        showCloseButton={false}
        className="top-[12%] max-w-[26rem]! translate-y-0 overflow-hidden rounded-[1.4rem]! border-border bg-popover p-0"
      >
        <DialogTitle className="sr-only">Find anything</DialogTitle>
        <Command shouldFilter={false} className="bg-transparent">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Cards, sets, folders, people, decks…"
            autoFocus
          />
          <CommandList className="max-h-[22rem]">
            <CommandEmpty>Nothing here by that name.</CommandEmpty>

            {items.length ? (
              <CommandGroup heading={`In ${account.name}`}>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.id}
                    onSelect={() => go(`/collectible/${encodeURIComponent(item.id)}`)}
                  >
                    <span className="relative size-7 shrink-0 overflow-hidden rounded-md bg-surface">
                      <Image src={item.thumb} alt="" fill sizes="28px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block overflow-hidden text-ellipsis whitespace-nowrap">{item.name}</span>
                    </span>
                    <span className="shrink-0 text-[0.72rem] text-muted-foreground">
                      {item.rarityLabel ?? `Rank ${item.rank}`}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {sets.length ? (
              <CommandGroup heading="Sets">
                {sets.map((set) => (
                  <CommandItem key={set.slug} value={set.slug} onSelect={() => go(`/collection/${set.slug}`)}>
                    <span className="relative size-7 shrink-0 overflow-hidden rounded-md bg-surface">
                      <Image src={set.cardArt.thumb} alt="" fill sizes="28px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{set.name}</span>
                    <Layers className="size-3.5 shrink-0 text-muted-foreground" />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {shelves.length ? (
              <CommandGroup heading="Folders">
                {shelves.map((folder) => (
                  <CommandItem key={folder.id} value={folder.id} onSelect={() => go(`/folder/${folder.id}`)}>
                    <FolderOpen className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                      {folder.name}
                    </span>
                    <span className="shrink-0 text-[0.72rem] text-muted-foreground tabular-nums">
                      {folder.items.length}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {wallets.length ? (
              <CommandGroup heading="Decks">
                {wallets.map((deck) => (
                  <CommandItem
                    key={deck.id}
                    value={deck.id}
                    onSelect={() => {
                      setAccount(deck.id);
                      go('/collection');
                    }}
                  >
                    <AccountAvatar account={deck} size={26} />
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{deck.name}</span>
                    <span className="shrink-0 text-[0.72rem] text-muted-foreground">
                      {deck.id === account.id ? 'You are here' : 'Switch'}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {people.length ? (
              <CommandGroup heading="People">
                {people.map((person) => (
                  <CommandItem key={person.handle} value={person.handle} onSelect={() => go(`/u/${person.handle}`)}>
                    <Boxes className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                      {person.name}
                    </span>
                    <span className="shrink-0 font-mono text-[0.72rem] text-muted-foreground">@{person.handle}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {going.length ? (
              <CommandGroup heading="Go to">
                {going.map((spot) => (
                  <CommandItem
                    key={spot.label}
                    value={spot.label}
                    onSelect={() => go(spot.href === '/u/me' ? `/u/${me}` : spot.href)}
                  >
                    <spot.icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{spot.label}</span>
                    <span className="shrink-0 text-[0.72rem] text-muted-foreground">{spot.hint}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
