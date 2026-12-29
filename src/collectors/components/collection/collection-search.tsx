'use client';

import Image from '@/image';
import Link from '@/link';
import { useRouter } from '@/navigation';
import { ChevronRight, Clock, FolderOpen, Layers, Sparkles, Wallet } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { EmptyState } from '@/components/empty-state';
import { getCollectible, traitStats } from '@/lib/data/collections';
import { formatCompact } from '@/lib/format';
import { useApp, useDeckFolders } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts, useOwnedItems, type CollectionHolding } from '@/lib/use-account';
import { useVisibleCollections } from '@/lib/use-hidden';
import type { Collectible, Collection, Expansion } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Finding something in a collection.
 *
 * A field that filters the list under it answers one question: which of the
 * things already on this screen match. That is the smallest useful fraction of
 * what somebody types into a search box in a wallet holding a hundred and
 * twenty collectibles across nine sets in three decks. They are looking for a
 * card, or a set, or the folder they put something in, or the deck it is
 * actually in, or every card with one trait on it.
 *
 * So this is a surface rather than a filter, and it follows the usual rules
 * for one:
 *
 *   it is useful before you type   the empty state is where you have been and
 *                                  what you have, not an instruction
 *   results are grouped by kind    six folders and six cards in one list is a
 *                                  list you have to read to use
 *   the strongest group leads      an exact set name beats forty cards whose
 *                                  names contain the same word
 *   every group is capped          with a way into the whole of it
 *   a deck is a result             the thing you are looking for is often in a
 *                                  deck you are not in, and the answer to that
 *                                  is to switch, not to say "no results"
 */

/** How many of each kind before it folds into a count. */
const CAP = 4;

function matches(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle);
}

export function CollectionSearch({
  query,
  holdings,
  onClose,
}: {
  query: string;
  /** The sets this deck holds, already filtered for hidden ones. */
  holdings: CollectionHolding[];
  onClose: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const decks = useLiveAccounts();
  const owned = useOwnedItems();
  const folders = useDeckFolders();
  const inspected = useApp((s) => s.inspected);
  const setAccount = useApp((s) => s.setAccount);
  const shelf = useVisibleCollections();

  const q = query.trim().toLowerCase();

  /* ----------------------------------------------------------- before you type */
  if (!q) {
    // Newest first, and only what still resolves: a recent that was sent on is
    // a recent that cannot be opened.
    const recent = [...inspected].reverse().map(getCollectible).filter(Boolean).slice(0, 8) as Collectible[];

    const sets = holdings.slice(0, 6);
    const traits = holdings.slice(0, 3).flatMap((h) => traitStats(h.collection.slug).slice(0, 2));

    return (
      <div className="flex flex-col gap-6">
        {recent.length ? (
          <Section icon={Clock} title="Where you were">
            <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4">
              {recent.map((item) => (
                <Link
                  key={item.id}
                  href={`/collectible/${item.id}`}
                  onClick={onClose}
                  className="flex w-[4.6rem] shrink-0 flex-col gap-1.5"
                >
                  <Thumb
                    src={item.thumb}
                    width={item.width}
                    height={item.height}
                    sizes="76px"
                    className="aspect-square w-full bg-surface"
                  />
                  <span className="truncate text-[0.68rem] text-muted-foreground">{item.shortName}</span>
                </Link>
              ))}
            </div>
          </Section>
        ) : null}

        {/* A deck is a place, and the thing somebody cannot find is often in
            one of the others. */}
        <Section icon={Wallet} title="Your decks">
          <div className="flex flex-col gap-1.5">
            {decks.map((deck) => (
              <Row
                key={deck.id}
                onSelect={() => {
                  setAccount(deck.id);
                  onClose();
                }}
                leading={<AccountAvatar account={deck} size={34} />}
                title={deck.name}
                hint={`${formatCompact(deck.ownedIds.size)} collectibles`}
                trailing={
                  deck.id === account.id ? (
                    <span className="rounded-full bg-[var(--brand-mint)]/15 px-2 py-0.5 text-[0.62rem] font-bold text-brand-ink">
                      In this one
                    </span>
                  ) : (
                    <span className="text-[0.72rem] font-semibold text-muted-foreground">Switch</span>
                  )
                }
              />
            ))}
          </div>
        </Section>

        {sets.length ? (
          <Section icon={Layers} title="Sets you hold">
            <div className="flex flex-wrap gap-1.5">
              {sets.map((h) => (
                <Chip
                  key={h.collection.slug}
                  href={`/collection/${h.collection.slug}`}
                  onSelect={onClose}
                  art={h.collection.cardArt.thumb}
                  label={h.collection.name}
                />
              ))}
            </div>
          </Section>
        ) : null}

        {folders.length ? (
          <Section icon={FolderOpen} title="Your folders">
            <div className="flex flex-wrap gap-1.5">
              {folders.map((folder) => (
                <Chip
                  key={folder.id}
                  href={`/folder/${folder.id}`}
                  onSelect={onClose}
                  label={folder.name}
                  count={folder.items.length}
                />
              ))}
            </div>
          </Section>
        ) : null}

        {traits.length ? (
          <Section icon={Sparkles} title="Traits worth a look">
            <div className="flex flex-wrap gap-1.5">
              {traits.map((stat) => (
                <Chip
                  key={`${stat.name}:${stat.value}`}
                  label={String(stat.value)}
                  hint={`${(stat.share * 100).toFixed(stat.share < 0.01 ? 1 : 0)}%`}
                  onSelect={onClose}
                />
              ))}
            </div>
          </Section>
        ) : null}
      </div>
    );
  }

  /* ---------------------------------------------------------------- results */
  const deckHits = decks.filter((d) => matches(d.name, q) || matches(d.handle, q));
  const setHits = shelf.filter((c) => matches(c.name, q));
  const expansionHits = shelf.flatMap((c) =>
    (c.expansions ?? []).filter((e) => matches(e.name, q) || matches(e.code, q)).map((e) => ({ set: c, expansion: e })),
  );
  const folderHits = folders.filter((f) => matches(f.name, q));
  const itemHits = owned.filter((i) => matches(i.name, q) || matches(i.shortName, q));
  // Traits across the sets this deck holds, deduped by value: the same word on
  // four sets is one thing to look for, not four.
  const traitHits = (() => {
    const seen = new Map<string, { name: string; value: string; share: number }>();
    for (const h of holdings) {
      for (const stat of traitStats(h.collection.slug)) {
        const key = `${stat.name}:${stat.value}`.toLowerCase();
        if (seen.has(key)) continue;
        if (matches(String(stat.value), q) || matches(stat.name, q)) {
          seen.set(key, { name: stat.name, value: String(stat.value), share: stat.share });
        }
      }
    }
    return [...seen.values()].sort((a, b) => a.share - b.share);
  })();

  const total =
    deckHits.length + setHits.length + expansionHits.length + folderHits.length + itemHits.length + traitHits.length;

  if (!total) {
    return (
      <EmptyState
        title={`Nothing matches “${query.trim()}”`}
        body="Try a set, a collectible, a folder, or a trait like Laser or Gold. Searching looks in this deck; the others are listed above when you clear the field."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {setHits.length ? (
        <Section icon={Layers} title="Sets" count={setHits.length}>
          <div className="flex flex-col gap-1.5">
            {setHits.slice(0, CAP).map((set) => (
              <SetRow key={set.slug} set={set} holdings={holdings} onSelect={onClose} />
            ))}
          </div>
        </Section>
      ) : null}

      {expansionHits.length ? (
        <Section icon={Layers} title="Releases" count={expansionHits.length}>
          <div className="flex flex-col gap-1.5">
            {expansionHits.slice(0, CAP).map(({ set, expansion }) => (
              <ExpansionRow key={`${set.slug}:${expansion.slug}`} set={set} expansion={expansion} onSelect={onClose} />
            ))}
          </div>
        </Section>
      ) : null}

      {itemHits.length ? (
        <Section icon={Sparkles} title="Collectibles" count={itemHits.length}>
          <div className="grid grid-cols-4 gap-2">
            {itemHits.slice(0, 8).map((item) => (
              <Link key={item.id} href={`/collectible/${item.id}`} onClick={onClose} className="flex flex-col gap-1.5">
                <Thumb
                  src={item.thumb}
                  width={item.width}
                  height={item.height}
                  sizes="88px"
                  className="aspect-square w-full bg-surface"
                />
                <span className="truncate text-[0.66rem] text-muted-foreground">{item.shortName}</span>
              </Link>
            ))}
          </div>
          {itemHits.length > 8 ? (
            <p className="px-0.5 pt-1 text-[0.74rem] text-muted-foreground">and {itemHits.length - 8} more</p>
          ) : null}
        </Section>
      ) : null}

      {folderHits.length ? (
        <Section icon={FolderOpen} title="Folders" count={folderHits.length}>
          <div className="flex flex-col gap-1.5">
            {folderHits.slice(0, CAP).map((folder) => (
              <Row
                key={folder.id}
                onSelect={() => {
                  onClose();
                  router.push(`/folder/${folder.id}`);
                }}
                leading={
                  <span className="grid size-[2.1rem] place-items-center rounded-xl bg-surface-raised text-muted-foreground">
                    <FolderOpen className="size-4" />
                  </span>
                }
                title={folder.name}
                hint={`${folder.items.length} inside`}
                trailing={<ChevronRight className="size-4 text-muted-foreground" />}
              />
            ))}
          </div>
        </Section>
      ) : null}

      {traitHits.length ? (
        <Section icon={Sparkles} title="Traits" count={traitHits.length}>
          <div className="flex flex-wrap gap-1.5">
            {traitHits.slice(0, 10).map((stat) => (
              <Chip
                key={`${stat.name}:${stat.value}`}
                label={stat.value}
                hint={`${(stat.share * 100).toFixed(stat.share < 0.01 ? 1 : 0)}%`}
                onSelect={onClose}
              />
            ))}
          </div>
        </Section>
      ) : null}

      {/* Last, and only when it has something to say: "it is in another deck"
          is the answer to a search that found nothing here, and an unhelpful
          interruption when it found plenty. */}
      {deckHits.length ? (
        <Section icon={Wallet} title="Decks" count={deckHits.length}>
          <div className="flex flex-col gap-1.5">
            {deckHits.map((deck) => (
              <Row
                key={deck.id}
                onSelect={() => {
                  setAccount(deck.id);
                  onClose();
                }}
                leading={<AccountAvatar account={deck} size={34} />}
                title={deck.name}
                hint={deck.handle}
                trailing={
                  <span className="text-[0.72rem] font-semibold text-muted-foreground">
                    {deck.id === account.id ? 'In this one' : 'Switch'}
                  </span>
                }
              />
            ))}
          </div>
        </Section>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

function Section({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: typeof Clock;
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="flex items-center gap-2 px-0.5 text-[0.7rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
        <Icon className="size-3.5" />
        {title}
        {count ? <span className="opacity-60 tabular-nums">{count}</span> : null}
      </h2>
      {children}
    </section>
  );
}

function Row({
  leading,
  title,
  hint,
  trailing,
  onSelect,
}: {
  leading: React.ReactNode;
  title: string;
  hint?: string;
  trailing?: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3.5 text-left transition-colors hover:bg-secondary"
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-semibold">{title}</span>
        {hint ? <span className="block truncate text-[0.72rem] text-muted-foreground">{hint}</span> : null}
      </span>
      {trailing ? <span className="shrink-0">{trailing}</span> : null}
    </button>
  );
}

function SetRow({ set, holdings, onSelect }: { set: Collection; holdings: CollectionHolding[]; onSelect: () => void }) {
  const held = holdings.find((h) => h.collection.slug === set.slug)?.owned.length ?? 0;
  return (
    <Link
      href={`/collection/${set.slug}`}
      onClick={onSelect}
      className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3.5 transition-colors hover:bg-secondary"
    >
      <Thumb
        src={set.cardArt.thumb}
        width={set.cardArt.width}
        height={set.cardArt.height}
        sizes="40px"
        className="size-[2.1rem] bg-surface-raised"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-semibold">{set.name}</span>
        <span className="block truncate text-[0.72rem] text-muted-foreground tabular-nums">
          {held ? `${held} held` : 'None of it yet'}
          {set.expansions?.length ? ` · ${set.expansions.length} releases` : ''}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function ExpansionRow({ set, expansion, onSelect }: { set: Collection; expansion: Expansion; onSelect: () => void }) {
  return (
    <Link
      href={`/collection/${set.slug}?expansion=${expansion.slug}`}
      onClick={onSelect}
      className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 pr-3.5 transition-colors hover:bg-secondary"
    >
      <span className="relative size-[2.1rem] shrink-0 overflow-hidden rounded-lg">
        <Image src={expansion.art.thumb} alt="" fill sizes="40px" className="object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-semibold">{expansion.name}</span>
        <span className="block truncate text-[0.72rem] text-muted-foreground">
          {set.name} · {expansion.code}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function Chip({
  label,
  hint,
  count,
  art,
  href,
  onSelect,
}: {
  label: string;
  hint?: string;
  count?: number;
  art?: string;
  href?: string;
  onSelect: () => void;
}) {
  const body = (
    <>
      {art ? (
        <span className="relative size-5 shrink-0 overflow-hidden rounded-[0.3rem]">
          <Image src={art} alt="" fill sizes="20px" className="object-cover" />
        </span>
      ) : null}
      <span className="truncate">{label}</span>
      {hint ? (
        <span className="shrink-0 text-[0.66rem] font-normal text-muted-foreground tabular-nums">{hint}</span>
      ) : null}
      {count !== undefined ? (
        <span className="shrink-0 text-[0.66rem] font-bold text-muted-foreground tabular-nums">{count}</span>
      ) : null}
    </>
  );

  const className = cn(
    'flex max-w-full items-center gap-1.5 rounded-full bg-surface py-1.5 pr-3 pl-2.5 text-[0.78rem] font-semibold transition-colors hover:bg-secondary',
  );

  if (href) {
    return (
      <Link href={href} onClick={onSelect} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onSelect} className={className}>
      {body}
    </button>
  );
}
