'use client';

import { ScrollChevrons } from '@/components/onboarding/scroll-chevrons';
import Image from '@/image';
import Link from '@/link';
import { AccountAvatar } from '@/components/avatar';
import { flapArt } from '@/components/accounts/deck-card';
import { YoursLogo } from '@/components/brand/logo';
import { ProgressRing } from '@/components/progress-ring';
import { collectionSize, collections, getCollectible, getCollection } from '@/lib/data/collections';
import { formatCompact } from '@/lib/format';
import { useApp } from '@/lib/stores/app-store';
import type { Collectible } from '@/lib/types';
import type { LiveAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

import { AlbumViewer, Leaf } from './album-viewer';

export function Album({ items, account }: { items: Collectible[]; account: LiveAccount }) {
  const remembered = useApp((s) => s.albumPage);
  const setAlbumPage = useApp((s) => s.setAlbumPage);
  return (
    <AlbumViewer
      items={items}
      account={account}
      remembered={remembered}
      setAlbumPage={setAlbumPage}
      getCollection={getCollection}
      cover={(back) => <Cover account={account} back={back} />}
    />
  );
}
/**
 * What is in the album, along the foot of its cover.
 *
 * A number says nine sets. A row of their own marks says which nine, and it
 * is the thing a collector reads first when somebody hands them a binder.
 */
function Spines({ account }: { account: LiveAccount }) {
  const inside = collections.filter((c) => c.items.some((i) => account.ownedIds.has(i.id)));
  const shown = inside.slice(0, 6);
  const rest = inside.length - shown.length;

  return (
    <div className="mt-auto mb-1 flex items-center justify-center gap-1.5">
      {shown.map((set) => (
        <span
          key={set.slug}
          title={set.name}
          className="relative block size-7 overflow-hidden rounded-[0.35rem] ring-1 ring-white/15"
        >
          <Image src={set.cardArt.thumb} alt="" fill sizes="28px" className="object-cover" />
        </span>
      ))}
      {rest > 0 ? (
        <span className="grid size-7 place-items-center rounded-[0.35rem] bg-white/10 text-[0.6rem] font-bold text-muted-foreground tabular-nums">
          +{rest}
        </span>
      ) : null}
    </div>
  );
}

/**
 * The covers, borrowed from the deck.
 *
 * A deck in this app is a pouch with its flap down: artwork behind, the name
 * and the money on it, and a bowed edge where the lid lies over the body. An
 * album of that deck should be recognisably the same object, so the front
 * carries the same flap and the back carries the same quiet underside.
 */
const FLAP = {
  borderBottomLeftRadius: '50% 22px',
  borderBottomRightRadius: '50% 22px',
};

function Cover({ account, back = false }: { account: LiveAccount; back?: boolean }) {
  const owns = [...account.ownedIds];
  const sets = new Set(owns.map((id) => getCollectible(id)?.collection).filter(Boolean));
  // The same rule the deck's own flap uses, out of the same function: good
  // shape first, rarity second, and never the picture the deck is wearing,
  // because the avatar is already showing that an inch below.
  const worn = account.avatarItem ? getCollectible(account.avatarItem) : undefined;
  const art = flapArt(account, worn);

  // The same figure the deck's own ring reports, and for the same reason: a
  // million Pixel Foxes would swamp every finite set beside them and leave the
  // ring reading empty for every deck in the app.
  const finite = collections.filter((c) => !c.supply && c.items.some((i) => account.ownedIds.has(i.id)));
  const reachable = finite.reduce((n, c) => n + collectionSize(c), 0);
  const toward = finite.reduce((n, c) => n + c.items.filter((i) => account.ownedIds.has(i.id)).length, 0);
  const done = reachable ? toward / reachable : 0;

  // The set this deck is nearest to finishing without having finished it. By
  // share rather than by count: nineteen of a twenty-five set is closer to
  // done than nineteen of a thousand, and the back cover is making a
  // suggestion rather than reporting a total.
  const closest = finite
    .map((set) => {
      const total = collectionSize(set);
      const held = set.items.filter((i) => account.ownedIds.has(i.id)).length;
      return { set, held, total, share: total ? held / total : 0 };
    })
    .filter((entry) => entry.share < 1)
    .sort((a, b) => b.share - a.share)[0];

  return (
    <Leaf className="leather" sheet={false}>
      <span aria-hidden className="leather-grain pointer-events-none absolute inset-0" />
      {back ? null : (
        <div
          className="relative isolate flex h-[46%] shrink-0 flex-col justify-between overflow-hidden px-5 pt-5 pb-9 pl-7"
          style={FLAP}
        >
          {art ? <Image src={art.image} alt="" fill sizes="420px" className="-z-10 object-cover" /> : null}
          {/* Heaviest where the words are. A flat scrim over the whole flap
              turns every deck into the same dark rectangle. */}
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-r from-black/88 via-black/58 to-black/20"
          />
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-transparent to-black/35"
          />
          <YoursLogo className="h-5 self-start opacity-85" />
          <p className="text-display text-[2.1rem] leading-[1.02] text-balance text-white">{account.name}</p>
        </div>
      )}

      <div
        className={cn(
          'relative flex min-h-0 flex-1 flex-col items-center px-6 pl-8 text-center',
          back ? 'justify-center gap-4' : 'gap-3',
        )}
      >
        {/* Sitting over the bow, the way a face sits on a pouch. Pulled up
            into the flap rather than parked under it, so the two halves read
            as one object. */}
        <AccountAvatar
          account={account}
          size={back ? 56 : 66}
          className={cn('ring-2 ring-white/15', !back && '-mt-8 ring-4 ring-surface-raised')}
        />
        {back ? null : <Spines account={account} />}
        {back ? (
          <>
            <p className="text-display text-[1.35rem] leading-tight text-balance text-white">That is everything</p>
            <p className="max-w-[17rem] text-[0.78rem] leading-snug text-pretty text-white/55">
              Every collectible in this deck, in the order the shelf keeps it. The empty pockets are what the sets have
              left to give.
            </p>
            {/* Not a full stop. The back of an album is where you work out
                what to go and find next, so it names the set you are nearest
                to finishing rather than simply saying there is no more. */}
            {closest ? (
              <Link
                href={`/collection/${closest.set.slug}`}
                className="flex items-center gap-2.5 rounded-full bg-white/[0.08] py-1.5 pr-4 pl-1.5 ring-1 ring-white/15 transition-colors hover:bg-white/15"
              >
                <span className="relative block size-7 shrink-0 overflow-hidden rounded-full">
                  <Image src={closest.set.cardArt.thumb} alt="" fill sizes="28px" className="object-cover" />
                </span>
                <span className="text-left">
                  <span className="block text-[0.52rem] font-semibold tracking-[0.1em] text-white/45 uppercase">
                    Closest to done
                  </span>
                  <span className="block text-[0.74rem] font-semibold text-white tabular-nums">
                    {closest.set.name}
                    <span className="font-normal text-white/55">
                      {' '}
                      {closest.held} of {closest.total}
                    </span>
                  </span>
                </span>
              </Link>
            ) : null}
            <YoursLogo className="mt-1 h-4 opacity-40" />
          </>
        ) : (
          // The same cue the intro uses, turned on its side: this one is a
          // page you pull rather than a stack you scroll. A line of type on
          // its own was a label; three chevrons leaning the way the gesture
          // goes is an instruction.
          <span className="flex items-center gap-2 text-white/55">
            <span className="text-[0.7rem] font-semibold tracking-[0.14em] uppercase">Swipe to open</span>
            <ScrollChevrons direction="right" />
          </span>
        )}
      </div>

      {/* The underside, printed the way the deck prints its own: how far
          through the sets you could finish, what is in it, and whose it is. */}
      <div className="relative flex items-center gap-3 py-3 pr-4 pl-7">
        <ProgressRing value={done} size={26} stroke={3} color="var(--brand-mint)" />
        <p className="min-w-0 flex-1 text-[0.74rem] font-semibold text-white tabular-nums">
          {formatCompact(owns.length)}{' '}
          <span className="font-normal text-white/50">
            {owns.length === 1 ? 'collectible' : 'collectibles'} · {sets.size} {sets.size === 1 ? 'set' : 'sets'}
          </span>
        </p>
        <p className="shrink-0 truncate font-mono text-[0.66rem] text-white/45">{account.handle}</p>
      </div>
    </Leaf>
  );
}
