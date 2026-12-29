'use client';

import { useState } from 'react';
import Link from '@/link';
import { AnimatePresence } from 'motion/react';
import { notFound } from '@/navigation';
import { toast } from 'sonner';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Award,
  ChevronRight,
  Copy,
  Expand,
  ExternalLink,
  FolderPlus,
  HandCoins,
  Heart,
  HeartOff,
  Link2,
  MoreHorizontal,
  PackageOpen,
  Printer,
  Share2,
  ShoppingBag,
  Star,
  StarOff,
  Tag,
  Target,
  Ticket,
  UserRound,
  UserRoundX,
} from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { AddToFolderSheet } from '@/components/collectible/add-to-folder-sheet';
import { edgeFor, foilFor, HoloCard } from '@/components/collectible/holo-card';
import { OverflowSheet } from '@/components/collectible/overflow-sheet';
import { seededRedemption } from '@/lib/redeem';
import { PhysicalPanel } from '@/components/collectible/physical-panel';
import { PrintSheet } from '@/components/collectible/print-sheet';
import { RedeemSheet } from '@/components/collectible/redeem-sheet';
import { QuickActions } from '@/components/collectible/quick-actions';
import { ZoomView } from '@/components/collectible/zoom-view';
import { BuySheet } from '@/components/market/buy-sheet';
import { ListSheet } from '@/components/market/list-sheet';
import { MakeOfferSheet } from '@/components/market/make-offer-sheet';
import { SellSheet } from '@/components/market/sell-sheet';
import { PackOpening } from '@/components/market/pack-opening';
import { OfferList } from '@/components/market/offer-list';
import { ownerOf, ProvenanceList } from '@/components/collectible/provenance';
import { CollectionSheet } from '@/components/collection/collection-sheet';
import { ModelView } from '@/components/collectible/model-view';
import { ShareSheet } from '@/components/collectible/share-sheet';
import { WantersSheet } from '@/components/collectible/wanters-sheet';
import { TraitGrid } from '@/components/collectible/trait-grid';
import { AnimatedNumber } from '@/components/animated-number';
import { Screen } from '@/components/shell/screen';
import { Tint, TintWash } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { missingFor, wantersOf } from '@/lib/data/wants';
import { useWanted } from '@/lib/use-wants';
import { useStanding } from '@/lib/use-standing';
import { useMoney } from '@/lib/use-money';
import { CeilingSheet } from '@/components/wants/ceiling-sheet';
import { MoveSheet } from '@/components/collectible/move-sheet';
import { handleOf, personaFor } from '@/lib/data/personas';
import type { Collectible } from '@/lib/types';
import { explorerTx } from '@/lib/explorer';
import { collectionSize, getCollectible, getCollection } from '@/lib/data/collections';
import { askingPrice, isListed, itemOffers, listingPrice, listingSeller, marketStats } from '@/lib/data/market';
import { formatBsv, formatCompact, formatDate, formatPercent, ordinal, shortOutpoint } from '@/lib/format';
import { costBasis } from '@/lib/data/market';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useEquip } from '@/lib/use-equip';
import { cn } from '@/lib/utils';

/**
 * A real one. The prototype also carries items it holds no inscription for —
 * local sets, and the part of Pixel Foxes it made rather than downloaded — and
 * printing their internal id under "Outpoint" would be a claim about the chain.
 */
const OUTPOINT = /^[0-9a-f]{64}_\d+$/;

/** Where this prototype is being served from, for a link somebody can paste. */
function origin(): string {
  return typeof window === 'undefined' ? '' : window.location.origin;
}

async function copy(value: string, message: string) {
  await navigator.clipboard.writeText(value);
  toast.success(message);
}

/**
 * One collectible.
 *
 * Everything on this screen belongs to the item: the ground, the panels, the
 * accent on the buttons. It is the strongest statement the tint engine makes,
 * and the reason a collection feels like a place rather than a folder.
 *
 * The card itself tilts and catches the light — see HoloCard. Rarity decides
 * how much foil it earns, so a common does not shimmer like a mythic.
 */
export default function CollectibleDetail({ params }: { params: { id: string } }) {
  const { id } = params;
  const item = getCollectible(decodeURIComponent(id));
  const account = useAccount();
  const openedPacks = useApp((s) => s.openedPacks);
  const myListings = useApp((s) => s.myListings);
  const cancelListing = useApp((s) => s.cancelListing);

  const [offering, setOffering] = useState(false);
  const [filing, setFiling] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [openingPack, setOpeningPack] = useState(false);
  const [buying, setBuying] = useState(false);
  const [listing, setListing] = useState(false);
  const [sellingTo, setSellingTo] = useState<(typeof offers)[number] | null>(null);
  const [zooming, setZooming] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [menu, setMenu] = useState(false);
  const equip = useEquip();

  if (!item) notFound();
  const collection = getCollection(item.collection);
  if (!collection) notFound();

  const owned = account.ownedIds.has(item.id);
  // A claim this wallet made beats the seeded history, and either beats
  // nothing: a hoodie somebody else redeemed is redeemed whoever holds it now.
  const myClaim = useApp((s) => s.redemptions)[item.id];
  const claimed = myClaim ?? seededRedemption(item);
  const wanted = useWanted();
  const money = useMoney();
  const standing = useStanding();
  const [ceiling, setCeiling] = useState(false);
  const [moving, setMoving] = useState(false);
  const onList = wanted.has(item.id);
  const [wanters, setWanters] = useState(false);
  const [about, setAbout] = useState(false);
  const toggleShowcase = useApp((s) => s.toggleShowcase);
  const starred = Boolean(useApp((s) => s.showcase)[account.id]?.includes(item.id));
  const after = owned ? wantersOf(item.id, missingFor(account.ownedIds)) : [];
  const stats = marketStats(item.collection);
  const price = askingPrice(item);
  // Somebody else's listing, fabricated — and only ever somebody else's, since
  // a stranger cannot have put your own card up for sale. Your listing is real
  // session state and outranks it on every line that mentions a price.
  const listed = !owned && isListed(item);
  const mine = myListings.find((l) => l.collectibleId === item.id);
  // Your price if you set one; otherwise whatever the seller is actually
  // asking, which is not the same number as what the thing is worth.
  const asking = mine?.price ?? (listed ? listingPrice(item) : price);
  const offers = itemOffers(item.id);
  const basis = costBasis(item);
  // Whatever figure the header ends up showing, the gain underneath is measured
  // against that one. A percentage that silently refers to a different number
  // than the one above it is worse than no percentage.
  // Always this item's own number. The set floor is useful context on an item
  // nobody has listed, but it is not what *this* one is worth, and a big "2.4"
  // over a thirty-BSV card reads as a price tag.
  const headline = mine || listed ? asking : price;
  const delta = headline - basis;
  // Not just passes: anything carrying a life cycle leads with where it is in
  // it. A ticket that has been through the door and a membership that has run
  // out are both facts that outrank the price.
  const isPass = Boolean(item.status);

  /**
   * Where to go and look at it for yourself. The local sets carry their own
   * link; everything off chain points at the transaction that put it there.
   */
  const project = item.url
    ? { href: item.url, label: 'Visit the project' }
    : OUTPOINT.test(item.id)
      ? {
          href: explorerTx(item.id),
          label: 'See the inscription on chain',
        }
      : null;
  // A pack is the one collectible whose point is to stop existing.
  const isPack = item.expansion === 'otherworldly-packs';
  const packOpened = openedPacks.includes(item.id);

  return (
    <Tint stops={item.palette.stops} intensity={1}>
      <div className="relative min-h-dvh bg-[var(--tint-bg)] text-[var(--tint-foreground)]">
        <TintWash height="86vh" />
        <Screen
          // Back to wherever this was opened from. A card is reached from the
          // set, the grid, the album, a feed, a search and a share link, and a
          // fixed href sends five of those six to a screen they have never
          // seen. The set's own page is only the destination for the sixth,
          // which is somebody arriving cold on a link.
          back={{ fallback: `/collection/${collection.slug}` }}
          title={collection.name}
          // The set is the context for everything else on this page, and the
          // one line naming it was the only place in the app where a set's
          // name did not lead anywhere. Same sheet the set's own screen opens.
          onTitleClick={() => setAbout(true)}
          eyebrow={owned ? 'In your collection' : 'Not owned'}
          action={
            <Button
              variant="secondary"
              size="icon-xl"
              className="bg-white/10 backdrop-blur-xl"
              aria-label="More actions"
              onClick={() => setMenu(true)}
            >
              <MoreHorizontal className="size-[1.15rem]" />
            </Button>
          }
        >
          <div className="flex flex-col gap-6 px-4 pt-1 pb-4">
            {/* The card tilts and catches the light; looking *closely* is a
                different job, so it gets its own affordance rather than
                fighting the tilt for the same tap. */}
            <div
              className={cn(
                'relative mx-auto w-full',
                collection.aspect === 'portrait' ? 'max-w-[18rem]' : 'max-w-[22rem]',
              )}
            >
              <div className="group/zoom relative block w-full">
                {/* Where the collectible ships geometry, the geometry is what
                    the card is. The still used to be the default with the
                    glTF one tap behind it, which meant the one thing that
                    makes these cards different was a thing you had to be told
                    about. It is the poster now: drawn underneath, and the
                    canvas fades over it as it arrives. */}
                {item.model ? (
                  <ModelView
                    src={item.model}
                    zoomable={false}
                    className="w-full"
                    poster={
                      <HoloCard
                        src={item.image}
                        alt={item.name}
                        width={item.width}
                        height={item.height}
                        priority
                        foil={foilFor(item.rarityLabel)}
                        edge={edgeFor(item.rarityLabel)}
                      />
                    }
                  />
                ) : (
                  <button
                    type="button"
                    aria-label="Look closer"
                    onClick={() => setZooming(true)}
                    className="block w-full cursor-zoom-in"
                  >
                    <HoloCard
                      src={item.image}
                      alt={item.name}
                      width={item.width}
                      height={item.height}
                      priority
                      foil={foilFor(item.rarityLabel)}
                      edge={edgeFor(item.rarityLabel)}
                    />
                  </button>
                )}
                {/* A button in its own right. On a flat card the whole
                    picture opens the viewer and this is decoration; on a 3D
                    one the picture is busy being dragged, so the only way in
                    is here. */}
                <button
                  type="button"
                  aria-label="Look closer"
                  onClick={() => setZooming(true)}
                  className="absolute right-2.5 bottom-2.5 flex size-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xl transition-colors group-hover/zoom:bg-black/60"
                >
                  <Expand className="size-[1.05rem]" />
                </button>
              </div>

              {item.model ? (
                <p className="mt-2.5 text-center text-[0.72rem] text-pretty text-[var(--tint-muted-foreground)]">
                  Drag to turn it. The picture everywhere else in the app is a still of this.
                </p>
              ) : null}
            </div>

            <header className="text-center">
              <h1 className="text-display text-[1.6rem] leading-tight text-balance">{item.shortName}</h1>

              {/* Who has it.
                  A collectible page that never says whose it is reads as a
                  catalogue entry; the owner is half of what makes an item an
                  item, and it is the thing somebody wants to tap when they
                  decide they want it. The chain of custody already knows —
                  this is the end of it, said once at the top instead of
                  inferred from a list further down. */}
              <OwnerLine item={item} owned={owned} />
              <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[0.8rem] text-[var(--tint-muted-foreground)]">
                {item.rarityLabel ? (
                  <span className="rounded-full bg-[var(--tint-accent)] px-2.5 py-0.5 text-[0.7rem] font-bold text-[var(--tint-accent-foreground)]">
                    {item.rarityLabel}
                  </span>
                ) : null}
                <span className="tabular-nums">
                  {ordinal(item.rank)} rarest of {formatCompact(collectionSize(collection))}
                </span>
                {/* Not where the name already is the number: Pixel Foxes
                    #623718 does not need to be told it is #623718. */}
                {item.mintNumber && item.shortName !== `#${item.mintNumber}` ? (
                  <span className="tabular-nums">· #{item.mintNumber}</span>
                ) : null}
              </p>
            </header>

            {isPass ? <PassStatus item={item} /> : null}

            <section className="rounded-[1.4rem] bg-[var(--tint-raised)] p-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[0.66rem] font-medium tracking-wide text-[var(--tint-muted-foreground)] uppercase">
                    {mine ? 'Your asking price' : listed ? 'Asking' : 'Estimated value'}
                  </p>
                  {/* Whichever unit the user reads prices in leads, and the
                      other sits under it. Both are always there: a price in
                      one unit only is a price somebody has to go and convert. */}
                  <p className="text-display mt-0.5 text-[1.9rem] leading-none tabular-nums">
                    <AnimatedNumber value={headline} format={(n) => money.price(n)} />
                    {money.fiatFirst ? null : (
                      <span className="ml-1.5 text-[0.95rem] font-semibold text-[var(--tint-muted-foreground)]">
                        BSV
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-[0.8rem] text-[var(--tint-muted-foreground)] tabular-nums">
                    {money.alt(headline)}
                  </p>
                </div>
                {owned ? (
                  <div className="text-right">
                    <p className="text-[0.66rem] text-[var(--tint-muted-foreground)]">You paid</p>
                    {/* What it cost is a price too, so it follows the same
                        unit as the one it is sitting next to. A dollar
                        headline over a bare BSV figure is two currencies in
                        one sentence. */}
                    <p className="text-[0.95rem] font-bold tabular-nums">{money.price(basis)}</p>
                    <p
                      className={cn(
                        'text-[0.78rem] font-semibold tabular-nums',
                        delta >= 0 ? 'text-positive' : 'text-destructive',
                      )}
                    >
                      {formatPercent(delta / basis)}
                    </p>
                  </div>
                ) : null}
              </div>

              {isPack && owned ? (
                <Button
                  variant="brand"
                  size="xl"
                  className="mt-4 w-full"
                  disabled={packOpened}
                  onClick={() => setOpeningPack(true)}
                >
                  <PackageOpen className="size-4" />
                  {packOpened ? 'Already opened' : 'Open this pack'}
                </Button>
              ) : null}

              <QuickActions
                className="mt-4"
                primary={
                  owned
                    ? {
                        icon: Tag,
                        label: mine ? 'Change your asking price' : 'List for sale',
                        onSelect: () => setListing(true),
                      }
                    : {
                        icon: ShoppingBag,
                        label: listed
                          ? `Buy for ${money.price(asking)}${money.fiatFirst ? '' : ' BSV'}`
                          : 'Not for sale',
                        onSelect: () => setBuying(true),
                        disabled: !listed,
                      }
                }
                rest={
                  owned
                    ? [
                        {
                          // Wearing it is the point of holding it. "Look
                          // closer" leaves the row rather than crowding it:
                          // the artwork above already carries its own badge
                          // for that, and six buttons on a narrow phone are
                          // six buttons under the size of a thumb.
                          icon: equip.isWorn(item.id) ? UserRoundX : UserRound,
                          label: equip.isWorn(item.id) ? 'Take off as your picture' : 'Equip as your picture',
                          onSelect: () => equip.toggle(item),
                        },
                        {
                          icon: FolderPlus,
                          label: 'Add to folder',
                          onSelect: () => setFiling(true),
                        },
                        {
                          icon: ArrowLeftRight,
                          label: 'Offer a trade',
                          href: `/market/trades?want=${encodeURIComponent(item.id)}`,
                        },
                        { icon: Share2, label: 'Share', onSelect: () => setSharing(true) },
                      ]
                    : [
                        {
                          // Wanting it is the cheapest thing a collector can
                          // do about a card that is not for sale, and the
                          // only one that reaches the person holding it.
                          icon: onList ? HeartOff : Heart,
                          label: onList ? 'Off your want list' : 'Put it on your want list',
                          onSelect: () => {
                            wanted.toggle(item.id);
                            if (!onList)
                              toast.success('On your want list', {
                                description: `Whoever holds ${item.shortName} can come to you.`,
                              });
                          },
                        },
                        {
                          // The want list, with a number on it. Wanting a card
                          // tells whoever holds it; a ceiling tells the app,
                          // which is the half that works at two in the morning.
                          icon: Target,
                          label: standing.on('item', item.id) ? 'Change your ceiling' : 'Watch for it under…',
                          onSelect: () => setCeiling(true),
                        },
                        { icon: HandCoins, label: 'Make an offer', onSelect: () => setOffering(true) },
                        {
                          icon: ArrowLeftRight,
                          label: 'Offer a trade',
                          href: `/market/trades?want=${encodeURIComponent(item.id)}`,
                        },
                        { icon: Share2, label: 'Share', onSelect: () => setSharing(true) },
                      ]
                }
              />

              {after.length ? (
                // The same row the card in the grid carries, because this
                // page is where somebody lands from a shared link and the
                // demand for a thing is half of what it is worth.
                <button
                  type="button"
                  onClick={() => setWanters(true)}
                  className="mt-3 flex w-full items-center gap-2 border-t border-[var(--tint-border)] pt-3 text-left"
                >
                  <span className="flex shrink-0 -space-x-2">
                    {after.slice(0, 3).map((who) => (
                      <Avatar
                        key={who.handle}
                        seed={who.handle}
                        size={22}
                        className="ring-2 ring-[var(--tint-raised)]"
                      />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[0.78rem] font-semibold">
                    {after.length === 1 ? `${after[0].name} wants this` : `${after.length} collectors want this`}
                  </span>
                  <ChevronRight className="size-3.5 shrink-0 text-[var(--tint-muted-foreground)]" />
                </button>
              ) : null}

              {!owned && !listed ? (
                <p className="mt-3 border-t border-[var(--tint-border)] pt-3 text-[0.76rem] text-pretty text-[var(--tint-muted-foreground)] tabular-nums">
                  Nobody has this one listed. The cheapest way into {collection.name} right now is{' '}
                  {formatBsv(stats.floor)} BSV.
                </p>
              ) : null}

              {mine ? (
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--tint-border)] pt-3">
                  <p className="text-[0.76rem] text-pretty text-[var(--tint-muted-foreground)]">
                    Listed. Anyone can buy it at this price until you take it down.
                  </p>
                  <button
                    type="button"
                    onClick={() => cancelListing(mine.id)}
                    className="shrink-0 text-[0.78rem] font-semibold text-destructive underline decoration-destructive/40 underline-offset-2"
                  >
                    Cancel
                  </button>
                </div>
              ) : null}
            </section>

            {offers.length > 0 ? (
              <Section title={`Offers (${offers.length})`}>
                <OfferList
                  offers={offers}
                  reference={asking}
                  referenceLabel={mine ? 'your price' : 'estimate'}
                  canSell={owned}
                  onSell={setSellingTo}
                />
              </Section>
            ) : null}

            {/* Above the traits, because whether the thing behind it has
                been claimed changes what the thing is. */}
            {item.physical ? (
              <PhysicalPanel item={item} claimed={claimed} owned={owned} onRedeem={() => setRedeeming(true)} />
            ) : null}

            {item.traits.length > 0 ? (
              <Section title="Traits" hint="Rarest first">
                <TraitGrid item={item} />
              </Section>
            ) : null}

            <Section title="Provenance">
              {/* Who made it and when you got it, above the chain of hands.
                  Every set has a publisher and a release date even where the
                  item carries neither, so this strip is never empty — and
                  "issued by" is the first question anybody asks of a
                  certificate, a ticket or a card. */}
              <dl className="mb-3 flex flex-col gap-0.5 rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.82rem]">
                <Row label="Issued by" value={item.issuer ?? collection.app ?? collection.name} />
                {item.venue ? <Row label="At" value={item.venue} /> : null}
                <Row
                  label={owned ? 'Acquired' : 'Released'}
                  value={formatDate(`${owned && item.attained ? item.attained : collection.released}T12:00:00.000Z`)}
                />
                {item.validThrough ? (
                  <Row label="Valid through" value={formatDate(`${item.validThrough}T12:00:00.000Z`)} />
                ) : null}
              </dl>
              <ProvenanceList item={item} owned={owned} />
            </Section>

            <Section title="On chain">
              <dl className="flex flex-col gap-0.5 rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.82rem]">
                {OUTPOINT.test(item.id) ? <Row label="Outpoint" value={shortOutpoint(item.id)} mono /> : null}
                {item.num ? <Row label="Inscription" value={item.num} mono /> : null}
                {item.serial ? <Row label="Serial" value={item.serial} mono /> : null}
                {item.contract ? <Row label="Contract" value={`${item.contract.slice(0, 10)}…`} mono /> : null}
                <Row label="Collection" value={collection.name} />
                {item.issuer ? <Row label="Issuer" value={item.issuer} /> : null}
              </dl>

              {/* Somewhere to go and check. The set's own site where it has
                  one, and the transaction that inscribed it where it does
                  not — which is the claim the rest of this block is making. */}
              {project ? (
                <a
                  href={project.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1.5 flex items-center gap-3 rounded-2xl bg-[var(--tint-surface)] p-3.5 text-[0.85rem] font-semibold transition-colors hover:bg-[var(--tint-raised)]"
                >
                  <ExternalLink className="size-4 shrink-0 text-[var(--tint-muted-foreground)]" />
                  <span className="min-w-0 flex-1">{project.label}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-[var(--tint-muted-foreground)]" />
                </a>
              ) : null}
            </Section>
          </div>
        </Screen>

        <MakeOfferSheet
          open={offering}
          onOpenChange={setOffering}
          collection={item.collection}
          collectibleId={item.id}
          floor={stats.floor}
          estimate={asking}
        />
        <AddToFolderSheet open={filing} onOpenChange={setFiling} collectibleIds={[item.id]} />
        <MoveSheet item={item} open={moving} onOpenChange={setMoving} />
        <BuySheet item={item} price={asking} seller={listingSeller(item)} open={buying} onOpenChange={setBuying} />
        <ListSheet item={item} open={listing} onOpenChange={setListing} />
        <SellSheet offer={sellingTo} open={sellingTo != null} onOpenChange={(next) => !next && setSellingTo(null)} />
        <ShareSheet open={sharing} onOpenChange={setSharing} item={item} />

        {item.physical ? <RedeemSheet open={redeeming} onOpenChange={setRedeeming} item={item} /> : null}

        <PrintSheet
          open={printing}
          onOpenChange={setPrinting}
          items={[item]}
          title={item.shortName}
          deck={account.name}
          owned={owned}
        />

        <CeilingSheet open={ceiling} onOpenChange={setCeiling} kind="item" target={item.id} />

        <CollectionSheet collection={collection} open={about} onOpenChange={setAbout} />

        {after.length ? <WantersSheet open={wanters} onOpenChange={setWanters} item={item} wanters={after} /> : null}
        <OverflowSheet
          open={menu}
          onOpenChange={setMenu}
          title={item.shortName}
          description={collection.name}
          actions={[
            /**
             * Favouriting is pinning.
             *
             * A favourite that only you can see is a bookmark, and this app
             * already has folders for that. What a collector means by "this is
             * one of my good ones" is that it should be on the wall, so the
             * star and the showcase are the same switch — and the hint says
             * so, because a star that quietly publishes something would be a
             * nasty surprise.
             */
            ...(owned
              ? [
                  {
                    icon: starred ? StarOff : Star,
                    label: starred ? 'Remove from favourites' : 'Favourite',
                    hint: starred ? 'Takes it off your showcase' : 'Pins it to your public showcase',
                    onSelect: () => {
                      toggleShowcase(account.id, item.id);
                      toast.success(starred ? 'Off your showcase' : 'On your showcase', {
                        description: starred
                          ? `${item.shortName} is no longer pinned.`
                          : `${item.shortName} now leads with your best.`,
                      });
                    },
                  },
                ]
              : []),
            { icon: Share2, label: 'Share', onSelect: () => setSharing(true) },
            {
              icon: Link2,
              label: 'Copy link',
              hint: 'The public page for this one',
              onSelect: () => copy(`${origin()}/collectible/${encodeURIComponent(item.id)}`, 'Link copied'),
            },
            {
              icon: Copy,
              label: 'Copy outpoint',
              hint: shortOutpoint(item.id),
              onSelect: () => copy(item.id, 'Outpoint copied'),
            },
            { icon: Expand, label: 'Look closer', onSelect: () => setZooming(true) },
            {
              // The audience for this app sleeves cards. A collection that
              // cannot be put in a binder is the one promise a collectible
              // wallet makes and never keeps.
              icon: Printer,
              label: 'Print this card',
              hint: 'Trading size, traits and provenance on the back',
              onSelect: () => setPrinting(true),
            },
            ...(owned
              ? [
                  {
                    icon: FolderPlus,
                    label: 'Add to folder',
                    onSelect: () => setFiling(true),
                  },
                  {
                    // Folders are shelves inside one deck; this is the other
                    // axis, and the only way to use it was to send the thing
                    // to your own handle. Here rather than in the icon row,
                    // which is five wide on purpose.
                    icon: ArrowLeftRight,
                    label: 'Move to another deck',
                    hint: 'Same keys, different shelf',
                    onSelect: () => setMoving(true),
                  },
                ]
              : []),
            ...(mine
              ? [
                  {
                    icon: Tag,
                    label: 'Cancel listing',
                    hint: `Asking ${formatBsv(mine.price)} BSV`,
                    tone: 'destructive' as const,
                    onSelect: () => {
                      cancelListing(mine.id);
                      toast.info('Listing cancelled', { description: item.shortName });
                    },
                  },
                ]
              : []),
          ]}
        />
        <AnimatePresence>{zooming ? <ZoomView item={item} onClose={() => setZooming(false)} /> : null}</AnimatePresence>

        {openingPack ? (
          <PackOpening key={item.id} packId={item.id} cards={10} onClose={() => setOpeningPack(false)} />
        ) : null}
      </div>
    </Tint>
  );
}

/** The current holder, as a face and a name that goes somewhere. */
function OwnerLine({ item, owned }: { item: Collectible; owned: boolean }) {
  const me = useAccount();
  const owner = ownerOf(item, owned);
  // Yours is a showcase too, and the page everybody else lands on when they
  // follow this card back. Not linking it was the one row in the app that
  // treated your own name as less of a thing than somebody else's.
  const handle = owner.you ? me.handle.split('@')[0] : handleOf(owner.name);
  const who = owner.you ? me : handle ? personaFor(handle) : undefined;

  const inner = (
    <>
      {who ? <AccountAvatar account={who} size={20} /> : <Avatar seed={handle ?? owner.name} size={20} />}
      <span className="truncate font-semibold">{owner.you ? 'You' : owner.name}</span>
      <ArrowUpRight className="size-3 shrink-0 opacity-60" />
    </>
  );

  return (
    <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[0.8rem] text-[var(--tint-muted-foreground)]">
      <span className="text-[0.74rem] opacity-80">Held by</span>
      {handle ? (
        <Link
          href={`/u/${handle}`}
          className="flex min-w-0 items-center gap-1.5 rounded-full bg-[var(--tint-surface)] py-1 pr-2.5 pl-1 transition-[filter] hover:brightness-110"
        >
          {inner}
        </Link>
      ) : (
        <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-[var(--tint-surface)] py-1 pr-2.5 pl-1">
          {inner}
        </span>
      )}
    </p>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="text-[0.95rem] font-bold">{title}</h2>
        {hint ? <p className="text-[0.72rem] text-[var(--tint-muted-foreground)]">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="shrink-0 text-[var(--tint-muted-foreground)]">{label}</dt>
      <dd
        className={cn(
          'min-w-0 overflow-hidden text-right font-medium text-ellipsis whitespace-nowrap',
          mono && 'font-mono text-[0.76rem]',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** Passes have a life cycle the art does not, and it is the headline. */
function PassStatus({ item }: { item: ReturnType<typeof getCollectible> }) {
  if (!item) return null;
  const tone =
    item.status === 'valid'
      ? 'bg-positive/15 text-positive'
      : item.status === 'redeemed'
        ? 'bg-[var(--tint-surface)] text-[var(--tint-muted-foreground)]'
        : 'bg-destructive/15 text-destructive';
  const Icon = item.kind === 'certificate' ? Award : Ticket;
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl py-3.5 pr-3.5 pl-[1.15rem]', tone)}>
      <Icon className="size-5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[0.88rem] font-bold capitalize">{item.status}</p>
        <p className="truncate text-[0.76rem] opacity-80">
          {item.venue}
          {item.validThrough ? ` · valid through ${item.validThrough}` : ''}
        </p>
      </div>
    </div>
  );
}
