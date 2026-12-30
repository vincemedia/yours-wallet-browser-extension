'use client';

import Link from '@/link';
import { useState } from 'react';
import {
  ArrowUpRight,
  AtSign,
  Bell,
  ChevronRight,
  Eye,
  History,
  Info,
  KeyRound,
  Palette,
  Plus,
  QrCode,
  RotateCcw,
  Share2,
  UserRound,
} from 'lucide-react';
import { DeckStack } from '@/components/accounts/deck-stack';
import { NewDeckSheet } from '@/components/accounts/new-deck-sheet';
import { Thumb } from '@/components/collectible/thumb';
import { Screen } from '@/components/shell/screen';
import { ScanButton } from '@/components/shell/scan-button';
import { FindButton } from '@/components/shell/find-button';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useUnread } from '@/lib/use-inbox';
import { getCollectible } from '@/lib/data/collections';
import { askingPrice } from '@/lib/data/market';
import { shortAddress } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts, type LiveAccount } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

/**
 * Decks.
 *
 * Switching wallets changes everything downstream — the collection, the
 * balances, the activity, the label on the tab you just came from — so the
 * switcher is the whole screen rather than a menu, and each account shows what
 * it actually holds before you commit to it.
 */
export default function AccountsPage() {
  const active = useAccount();
  // The live ones: anything bought, sold or swapped this session counts here
  // too, or the switcher quietly disagrees with every screen it leads to.
  const wallets = useLiveAccounts();
  const setAccount = useApp((s) => s.setAccount);
  const unread = useUnread(active.id);
  const [explaining, setExplaining] = useState(false);
  const [making, setMaking] = useState(false);

  return (
    <Screen
      large
      title={
        <button
          type="button"
          onClick={() => setExplaining(true)}
          className="flex items-center gap-1.5 text-left transition-opacity hover:opacity-80"
        >
          Decks
          <Info className="size-[1.05rem] text-muted-foreground" />
        </button>
      }
      eyebrow="Your"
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
    >
      <div className="flex flex-col gap-5 px-4 pt-2">
        <DeckStack decks={wallets} activeId={active.id} onSelect={setAccount} />

        {/* Under the stack rather than on top of it: the decks are the screen,
            and the two ways to end up with another one are what you do when
            none of the ones on screen is the one you wanted. */}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="xl" className="max-[370px]:px-2 flex-1" onClick={() => setMaking(true)}>
            <Plus className="size-4" />
            New deck
          </Button>
          <Button variant="secondary" size="xl" className="max-[370px]:px-2 flex-1" asChild>
            <Link href="/restore">
              <RotateCcw className="size-4" />
              Restore wallet
            </Link>
          </Button>
        </div>

        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[0.95rem] font-bold">{active.name}</h2>
          <div className="overflow-hidden rounded-[1.4rem] bg-surface">
            <Row
              href={`/u/${active.handle.split('@')[0]}`}
              icon={Eye}
              label="Public showcase"
              hint="How the community sees this collection"
              trailing={<ShowcasePeek account={active} />}
            />
            <Row href="/settings/profile" icon={UserRound} label="Profile and avatar" />
            {/* A handle is the thing you give somebody. The address under it
                is an implementation detail of this one, and leading with it
                asks a collector to copy thirty-four characters they will never
                read back. */}
            <Row href="/settings/handle" icon={AtSign} label="Your handle" hint={active.handle} />
            <Row href="/receive" icon={QrCode} label="Receive" hint="Code, link and key" />
            <Row href="/activity" icon={History} label="Activity" hint="Everything this deck has done" />
            <Row href="/settings/backups" icon={KeyRound} label="Keys and backup" />
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[0.95rem] font-bold">App</h2>
          <div className="overflow-hidden rounded-[1.4rem] bg-surface">
            <Row href="/settings" icon={Palette} label="Settings" />
            <Row href="/welcome" icon={Share2} label="Replay the intro" />
          </div>
        </section>
      </div>

      <NewDeckSheet open={making} onOpenChange={setMaking} />

      <BottomSheet
        open={explaining}
        onOpenChange={setExplaining}
        title="Decks"
        description="One wallet, kept in separate piles."
      >
        <div className="flex flex-col gap-3">
          <p className="text-[0.88rem] leading-relaxed text-pretty text-muted-foreground">
            A deck is a wallet of its own: its own address, its own coins, its own cards. Collectors keep the things
            they are trading apart from the things they would never sell, and a wallet that makes you keep both in one
            pile is a wallet you stop trusting with either.
          </p>
          <p className="text-[0.88rem] leading-relaxed text-pretty text-muted-foreground">
            Everything in the app follows the deck you are in: the balances, the collection, the activity, the name on
            this tab. Switching is one tap, and nothing moves between decks unless you send it.
          </p>
          <p className="text-[0.88rem] leading-relaxed text-pretty text-muted-foreground">
            Demo decks reset when you leave. For a real wallet, keep each independent recovery phrase and its original
            backup settings safe.
          </p>

          <div className="mt-1 overflow-hidden rounded-[1.3rem] bg-surface">
            <Row href={`/u/${active.handle.split('@')[0]}`} icon={Eye} label="See this deck as a stranger does" />
            <Row href="/receive" icon={QrCode} label="Receive into this deck" hint={shortAddress(active.address)} />
            <Row href="/send" icon={ArrowUpRight} label="Move something out" />
            <Row href="/settings/backups" icon={KeyRound} label="Keys and backup" />
          </div>
        </div>
      </BottomSheet>
    </Screen>
  );
}

function Row({
  href,
  icon: Icon,
  label,
  hint,
  trailing,
}: {
  href: string;
  icon: typeof Bell;
  label: string;
  hint?: string;
  /** Before the chevron, for a row whose subject can be shown. */
  trailing?: React.ReactNode;
}) {
  return (
    <Link href={href} className="flex items-center gap-3 p-3.5 transition-colors hover:bg-secondary">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] font-semibold">{label}</span>
        {hint ? <span className="block truncate text-[0.72rem] text-muted-foreground">{hint}</span> : null}
      </span>
      {trailing ? <span className="shrink-0">{trailing}</span> : null}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

/**
 * What is actually on the showcase, on the row that opens it.
 *
 * "How the community sees this collection" is a description of a page. The
 * page itself leads with a grail and a wall of highlights, and three of those
 * overlapping with a count after them says the same thing in the only
 * language this app is in.
 *
 * Same order the showcase uses, so the first one here is the first one there:
 * whatever has been picked, and otherwise the dearest.
 */
function ShowcasePeek({ account }: { account: LiveAccount }) {
  const showcase = useApp((s) => s.showcase);
  const picked = showcase[account.id] ?? [];

  const owned = [...account.ownedIds].map(getCollectible).filter(Boolean) as Collectible[];
  const highlights = picked.length
    ? (picked.map((id) => getCollectible(id)).filter(Boolean) as Collectible[])
    : [...owned].sort((a, b) => askingPrice(b) - askingPrice(a));

  if (!highlights.length) return null;
  const shown = highlights.slice(0, 3);
  const rest = highlights.length - shown.length;

  return (
    <span className="flex items-center gap-1.5">
      <span className="flex -space-x-2">
        {shown.map((item, i) => (
          <Thumb
            key={item.id}
            src={item.thumb}
            width={item.width}
            height={item.height}
            sizes="32px"
            radius="rounded-lg"
            className="size-8 bg-background ring-2 ring-surface"
            style={{ zIndex: shown.length - i }}
          />
        ))}
      </span>
      {rest > 0 ? (
        <span className="rounded-full bg-background px-2 py-0.5 text-[0.66rem] font-bold text-muted-foreground tabular-nums">
          +{rest}
        </span>
      ) : null}
    </span>
  );
}
