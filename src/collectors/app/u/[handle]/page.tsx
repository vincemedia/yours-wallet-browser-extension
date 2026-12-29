'use client';
import { DemoExternal } from '@/components/demo-external';

import { useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { notFound } from '@/navigation';
import { ArrowUpRight, Pencil, Share2, X } from 'lucide-react';
import { VerifiedMark } from '@/components/brand/verified-mark';
import { AccountAvatar } from '@/components/avatar';
import { YoursLogo } from '@/components/brand/logo';
import { ProgressRing } from '@/components/progress-ring';
import { GrailSheet } from '@/components/showcase/grail-sheet';
import { HighlightsSheet } from '@/components/showcase/highlights-sheet';
import { LookingFor } from '@/components/showcase/looking-for';
import { ShowcaseActions } from '@/components/showcase/quick-actions';
import { ShowcaseShareSheet } from '@/components/showcase/share-sheet';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { accountById } from '@/lib/data/accounts';
import { personaFor } from '@/lib/data/personas';
import { useApp } from '@/lib/stores/app-store';
import { collectionSize, collections, getCollectible } from '@/lib/data/collections';
import { askingPrice, usd } from '@/lib/data/market';
import { formatCompact, formatUsd } from '@/lib/format';
import { valueOfIds } from '@/lib/portfolio';
import { useMadeAccounts } from '@/lib/use-account';
import type { Collectible } from '@/lib/types';

/**
 * The public showcase.
 *
 * Deliberately outside the app shell: no tab bar, no account switcher, nothing
 * that implies the viewer is signed in. This is the page a collector sends
 * someone, and what it has to do is make the collection look good and say where
 * it lives.
 *
 * The header takes the colours of the single best thing in the collection,
 * which is the most flattering possible reading of someone's holdings and
 * exactly what a showcase is for.
 *
 * Your own showcase is editable in place. Not behind a settings screen: the
 * page you are looking at is the page you are arranging, and the only sane
 * place to decide a card does not belong on the wall is while looking at the
 * wall. Everyone else's is exactly what it was.
 */
export default function ShowcasePage({ params }: { params: { handle: string } }) {
  const { handle } = params;
  // What the account is wearing right now, not what it shipped wearing: a
  // showcase that lags the picture you just equipped is the one screen where
  // that lag is most visible.
  const equipped = useApp((s) => s.equipped);
  const showcase = useApp((s) => s.showcase);
  const grails = useApp((s) => s.grails);
  const activeAccountId = useApp((s) => s.activeAccountId);
  const toggleShowcase = useApp((s) => s.toggleShowcase);
  const [arranging, setArranging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pickingGrail, setPickingGrail] = useState(false);
  const [sharing, setSharing] = useState(false);
  /**
   * Who this page is about.
   *
   * A rented name is not in the catalogue — it was taken this session — so
   * looking it up has to try the plans as well, or renting a handle quietly
   * breaks the one link the whole feature exists to make shareable.
   */
  const plans = useApp((s) => s.handlePlans);
  const made = useMadeAccounts();
  const rentedBy = Object.entries(plans).find(([, p]) => p.name === handle)?.[0];
  const found =
    personaFor(handle) ??
    (rentedBy ? accountById.get(rentedBy) : undefined) ??
    made.find((a) => a.handle.split('@')[0] === handle);
  if (!found) notFound();
  // Wearing the name it rents, not the one it shipped with — this is the page
  // that name was bought for.
  const rented = plans[found.id];
  const base = rented ? { ...found, handle: `${rented.name}@yours.org` } : found;
  const account = base.id in equipped ? { ...base, avatarItem: equipped[base.id] ?? undefined } : base;

  const value = valueOfIds(account.owns);

  // Best first: a showcase leads with the grail, not with whatever minted
  // first. Left for the compiler to memoize — a hand-written useMemo over a
  // sorted copy is exactly the shape it refuses to preserve.
  const owned = (account.owns.map(getCollectible).filter(Boolean) as Collectible[]).sort(
    (a, b) => askingPrice(b) - askingPrice(a),
  );
  // Dearest is the default, not the rule. The most expensive thing in a deck
  // is often not the thing its owner would hang on the wall.
  const chosenGrail = grails[account.id];
  const hero = owned.find((i) => i.id === chosenGrail) ?? owned[0];

  // Yours to arrange. Picked in the order they were tapped; unpicked falls
  // back to the dearest twelve, so a showcase is good before anybody touches
  // it and better after.
  const mine = account.id === activeAccountId;
  const picked = showcase[account.id] ?? [];
  const byId = new Map(owned.map((i) => [i.id, i]));
  const highlights = picked.length
    ? (picked.map((id) => byId.get(id)).filter(Boolean) as Collectible[])
    : owned.slice(0, 12);

  const sets = collections
    .map((c) => ({
      collection: c,
      count: c.items.filter((i) => account.owns.includes(i.id)).length,
    }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <Tint stops={hero?.palette.stops} intensity={0.95}>
      <div className="min-h-dvh bg-[var(--tint-bg)] text-[var(--tint-foreground)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[60vh]"
          style={{ backgroundImage: 'var(--tint-hero)' }}
        />

        <div className="relative mx-auto w-full max-w-md px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-16">
          <header className="flex items-center justify-between">
            {/* The mark is the way back. A showcase is a page somebody is
                sent, and the wallet it came out of is the one thing it should
                always be one tap from. */}
            <Link href="/collection" aria-label="Open Yours">
              <YoursLogo className="h-6 text-[var(--tint-foreground)] transition-opacity hover:opacity-75" />
            </Link>
            {/* Yours is not a page you need telling how to open. The one
                thing missing from your own showcase was a way to send it. */}
            {mine ? (
              <Button variant="tint" size="sm" className="h-9 rounded-full px-3.5" onClick={() => setSharing(true)}>
                <Share2 className="size-3.5" />
                Share
              </Button>
            ) : (
              <Button variant="tint" size="sm" className="h-9 rounded-full px-3.5" asChild>
                <Link href="/collection">
                  Open in Yours
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            )}
          </header>

          <section className="mt-8 flex flex-col items-center text-center">
            <AccountAvatar account={account} size={84} className="ring-2 ring-[var(--tint-accent)]" />
            <h1 className="text-display mt-4 flex items-center gap-1.5 text-[1.7rem] leading-none">
              {account.name}
              <VerifiedMark className="size-5" />
            </h1>
            <p className="mt-1 font-mono text-[0.8rem] text-[var(--tint-muted-foreground)]">
              {account.handle.includes('@') ? account.handle : `@${account.handle}`}
            </p>
            <p className="mt-2 max-w-[20rem] text-[0.85rem] text-balance text-[var(--tint-muted-foreground)]">
              {account.blurb}
            </p>

            <dl className="mt-5 flex w-full justify-center gap-6">
              <Stat label="Collectibles" value={String(owned.length)} />
              <Stat label="Sets" value={String(sets.length)} />
              <Stat label="Value" value={formatUsd(value.usd, { compact: true })} />
            </dl>

            {/* Not on your own page: sending yourself a fiver is not a
                feature, and the edit controls are already the answer to "what
                can I do here" when the page is yours. */}
            {mine ? null : <ShowcaseActions handle={handle} name={account.name} className="mt-5" />}
          </section>

          {hero ? (
            <section className="mt-8">
              <h2 className="mb-2.5 text-[0.95rem] font-bold">Grail item</h2>
              <Link
                href={`/collectible/${encodeURIComponent(hero.id)}`}
                className="group relative block overflow-hidden rounded-[1.5rem] bg-[var(--tint-raised)]"
              >
                {/* The piece someone is being shown is the one thing on this
                    page that should not be cropped. It sits on a wash of its
                    own colours instead: the artwork is scaled up and blurred
                    behind it so a portrait card has a ground to stand on
                    rather than two grey bars. */}
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={hero.image}
                    alt=""
                    aria-hidden
                    fill
                    sizes="(max-width: 448px) 100vw, 416px"
                    className="scale-125 object-cover opacity-45 blur-2xl saturate-150"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(120% 80% at 50% 0%, ${hero.palette.stops[1]}3d, transparent 70%)`,
                    }}
                  />
                  {/* A slow sweep of the item's brightest colour across the
                      ground, which is the whole of the "special effect": one
                      light moving over a still picture. */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -inset-y-10 -left-1/2 w-1/2 rotate-12 animate-[grail-sweep_7s_var(--ease-in-out-soft)_infinite] blur-2xl"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${hero.palette.stops[1]}59, transparent)`,
                    }}
                  />
                  <Image
                    src={hero.image}
                    alt={hero.name}
                    fill
                    priority
                    sizes="(max-width: 448px) 100vw, 416px"
                    className="relative object-contain p-4 drop-shadow-[0_18px_40px_rgba(0,0,0,0.55)] transition-transform duration-[var(--dur-slow)] group-hover:scale-[1.04]"
                  />
                </div>
                {mine ? (
                  <button
                    type="button"
                    aria-label="Choose what leads your showcase"
                    onClick={(e) => {
                      // The card around this is a link to the collectible.
                      e.preventDefault();
                      e.stopPropagation();
                      setPickingGrail(true);
                    }}
                    className="absolute top-3 right-3 z-10 flex h-8 items-center gap-1.5 rounded-full bg-black/55 pr-3 pl-2.5 text-[0.72rem] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                  >
                    <Pencil className="size-3" />
                    Change
                  </button>
                ) : null}
                <div className="flex items-end justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-[1.05rem] leading-tight font-bold">{hero.shortName}</p>
                    <p className="truncate text-[0.74rem] text-[var(--tint-muted-foreground)]">
                      {hero.rarityLabel ?? `Rank ${hero.rank}`}
                    </p>
                  </div>
                  <p className="shrink-0 text-[0.95rem] font-bold tabular-nums">{formatUsd(usd(askingPrice(hero)))}</p>
                </div>
              </Link>
            </section>
          ) : null}

          {mine ? (
            <GrailSheet
              open={pickingGrail}
              onOpenChange={setPickingGrail}
              accountId={account.id}
              owned={owned}
              chosen={hero?.id}
            />
          ) : null}

          <LookingFor account={account} mine={mine} />

          <section className="mt-8">
            <h2 className="mb-2.5 text-[0.95rem] font-bold">Sets</h2>
            <ul className="flex flex-col gap-1.5">
              {sets.map(({ collection, count }) => (
                <li key={collection.slug}>
                  <Link
                    href={`/collection/${collection.slug}`}
                    className="flex items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-2.5"
                  >
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-xl">
                      <Image src={collection.cardArt.thumb} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] font-semibold">{collection.name}</span>
                      <span className="block text-[0.72rem] text-[var(--tint-muted-foreground)] tabular-nums">
                        {count} of {formatCompact(collectionSize(collection))}
                      </span>
                    </span>
                    <ProgressRing
                      value={count / collectionSize(collection)}
                      size={30}
                      stroke={3}
                      color="var(--tint-accent)"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-8">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h2 className="text-[0.95rem] font-bold">
                Highlights
                <span className="ml-2 text-[0.72rem] font-normal text-[var(--tint-muted-foreground)] tabular-nums">
                  {formatCompact(owned.length)} in all
                </span>
              </h2>
              {mine ? (
                <div className="flex shrink-0 items-center gap-2">
                  {picked.length ? (
                    <button
                      type="button"
                      onClick={() => setEditing((e) => !e)}
                      className="text-[0.74rem] font-semibold text-[var(--tint-muted-foreground)] transition-colors hover:text-[var(--tint-foreground)]"
                    >
                      {editing ? 'Done' : 'Rearrange'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setArranging(true)}
                    className="flex items-center gap-1 rounded-full bg-[var(--tint-surface)] px-3 py-1.5 text-[0.74rem] font-semibold transition-[filter] hover:brightness-110"
                  >
                    <Pencil className="size-3" />
                    {picked.length ? 'Edit' : 'Choose'}
                  </button>
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {highlights.map((item) => (
                <div key={item.id} className="relative">
                  <Link
                    href={`/collectible/${encodeURIComponent(item.id)}`}
                    className="relative block aspect-square overflow-hidden rounded-xl"
                  >
                    <Image
                      src={item.thumb}
                      alt={item.name}
                      fill
                      sizes="(max-width: 448px) 30vw, 128px"
                      className="object-cover"
                    />
                  </Link>
                  {/* Taking one down is one tap from the wall itself, which is
                      where you noticed it did not belong. */}
                  {mine && editing ? (
                    <button
                      type="button"
                      onClick={() => toggleShowcase(account.id, item.id)}
                      aria-label={`Take ${item.shortName} off the showcase`}
                      className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-destructive text-white ring-2 ring-[var(--tint-bg)] transition-transform hover:scale-110"
                    >
                      <X className="size-3.5" strokeWidth={3} />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            {/* A deck with nothing in it has nothing picked for it either,
                and promising twelve of them is the one line on the page that
                would then be untrue. */}
            {mine && !picked.length && highlights.length ? (
              <p className="mt-3 px-4 text-center text-[0.72rem] text-pretty text-[var(--tint-muted-foreground)]">
                Picked for you: your dearest twelve. Choose your own and these step aside.
              </p>
            ) : null}
            {!highlights.length ? (
              <p className="mt-3 px-4 text-center text-[0.72rem] text-pretty text-[var(--tint-muted-foreground)]">
                {mine ? 'Nothing to show yet. Whatever lands in this deck turns up here.' : 'Nothing on the wall yet.'}
              </p>
            ) : null}
          </section>

          <p className="mt-10 text-center text-[0.72rem] text-[var(--tint-muted-foreground)]">
            Kept in Yours ·{' '}
            <DemoExternal
              href="https://yours.org"
              className="underline underline-offset-2 transition-colors hover:text-[var(--tint-foreground)]"
            >
              yours.org
            </DemoExternal>
          </p>

          {mine ? (
            <ShowcaseShareSheet
              open={sharing}
              onOpenChange={setSharing}
              handle={account.handle.split('@')[0]}
              name={account.name}
            />
          ) : null}

          {mine ? (
            <HighlightsSheet
              open={arranging}
              onOpenChange={setArranging}
              accountId={account.id}
              owned={owned}
              chosen={picked}
            />
          ) : null}
        </div>
      </div>
    </Tint>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <dd className="text-[1.15rem] leading-none font-bold tabular-nums">{value}</dd>
      <dt className="mt-1 text-[0.66rem] text-[var(--tint-muted-foreground)]">{label}</dt>
    </div>
  );
}
