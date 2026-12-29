'use client';

import { useEffect, useRef, useState } from 'react';
import Image from '@/image';
import Link from '@/link';
import { useRouter } from '@/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Expand,
  Flame,
  FolderPlus,
  Heart,
  HeartOff,
  MoreHorizontal,
  ShoppingBag,
  Star,
  StarOff,
  Tag,
  UserRound,
  UserRoundX,
  X,
} from 'lucide-react';
import { Avatar } from '@/components/avatar';
import { Confetti } from '@/components/confetti';
import { CollectibleTile, gridClass } from '@/components/collectible/tile';
import { AddToFolderSheet } from '@/components/collectible/add-to-folder-sheet';
import { BurnSheet } from '@/components/collectible/burn-sheet';
import { edgeFor, foilFor, HoloCard } from '@/components/collectible/holo-card';
import { ModelView } from '@/components/collectible/model-view';
import { OnMarketSticker } from '@/components/collectible/on-market-sticker';
import { OverflowSheet } from '@/components/collectible/overflow-sheet';
import { WantersSheet } from '@/components/collectible/wanters-sheet';
import { ListSheet } from '@/components/market/list-sheet';
import { MakeOfferSheet } from '@/components/market/make-offer-sheet';
import { ZoomView } from '@/components/collectible/zoom-view';
import { Stagger, StaggerItem } from '@/components/stagger';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { collectionSize, getCollection } from '@/lib/data/collections';
import { askingPrice, isListed, listingPrice, marketStats, usd } from '@/lib/data/market';
import { formatBsv, formatCompact, formatUsd, ordinal } from '@/lib/format';
import { missingFor, wantersOf } from '@/lib/data/wants';
import type { OnMarket } from '@/lib/market-state';
import { useMoney } from '@/lib/use-money';
import { useApp } from '@/lib/stores/app-store';
import { useAccount } from '@/lib/use-account';
import { useWanted } from '@/lib/use-wants';
import { useEquip } from '@/lib/use-equip';
import type { Collectible, Collection } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * The grid, and the card that comes out of it.
 *
 * Tapping a tile does not navigate — the artwork grows out of its own place in
 * the grid into a full card, carrying its colour with it, and the rest of the
 * screen falls away behind it. That continuity is the point: a collection
 * should feel like a drawer you are lifting something out of, not a list that
 * replaces itself with a page.
 *
 * Built on shared-layout animation, so the same DOM identity moves from tile to
 * card. The route still exists underneath for deep links and for everything
 * that does not fit on the card.
 */
/** Where a grid stops assembling and starts just being there. */
const ASSEMBLE_LIMIT = 180;

/**
 * The tumble: how a tile arrives when the grid is something you scroll through
 * rather than something you landed on.
 *
 * Tipped away from the viewer and dropped into place, which is the one piece of
 * depth the app allows itself outside a card. The column does the staggering
 * rather than the index — a row whose two halves land together is a row that
 * snaps, and a row whose right half arrives a beat later is a row that falls.
 */
const TUMBLE_IN = { opacity: 0, y: 44, rotateX: -16, scale: 0.94 };
const TUMBLE_REST = { opacity: 1, y: 0, rotateX: 0, scale: 1 };
const TUMBLE_LAG = 0.085;

export function RevealGrid({
  items,
  collection,
  ownedIds,
  density = 2,
  className,
  selection,
  tumble = false,
  market,
  onBuy,
}: {
  items: Collectible[];
  /**
   * The set this grid belongs to. Omit for a mixed feed: tiles then show their
   * full names and crop square, because a row of mixed portrait and square
   * artwork is a row that does not line up.
   */
  collection?: Collection;
  ownedIds: Set<string>;
  density?: 2 | 4;
  className?: string;
  /** In selection mode a tile picks instead of opening its card. */
  selection?: { active: boolean; has: (id: string) => boolean; toggle: (id: string) => void };
  /**
   * Each tile tips into place as it is scrolled to, the right column a beat
   * behind the left. For a feed you fall down rather than a set you arrived at.
   */
  tumble?: boolean;
  /**
   * What the market is doing to each tile, where that is the point of the
   * grid. Given one, a tile nobody is selling opens a bid rather than a card:
   * there is nothing to buy, and the card's only button would say so.
   */
  market?: (item: Collectible) => OnMarket | undefined;
  /** Told what was bought, for a feed that would rather keep it than drop it. */
  onBuy?: (item: Collectible) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  // The one you are bidding on, which is a different thing from the one you
  // have open: a snipe has no card worth expanding, only an offer to make.
  const [bidId, setBidId] = useState<string | null>(null);
  const bid = items.find((i) => i.id === bidId) ?? null;
  const open = items.find((i) => i.id === openId) ?? null;
  const openCollection = open ? (collection ?? getCollection(open.collection)) : undefined;
  const acquire = useApp((s) => s.acquire);
  const accountId = useApp((s) => s.activeAccountId);
  // What arrived this session and has not been opened. Opening a card is what
  // makes it stop being new, so the mark clears itself by being used.
  const gained = useApp((s) => s.acquired[s.activeAccountId]);
  const inspected = useApp((s) => s.inspected);
  const markInspected = useApp((s) => s.markInspected);
  const isFresh = (id: string) => Boolean(gained?.includes(id)) && !inspected.includes(id);

  // An expanded card owns the screen; the page behind it should not scroll.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenId(null);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  /**
   * Past a few hundred tiles the stagger stops being an animation and starts
   * being the frame budget: one variant-propagating parent walks every child
   * on every render, and a set of a million appends sixty more every time you
   * reach the bottom. Long grids assemble plainly.
   */
  const animated = !tumble && items.length <= ASSEMBLE_LIMIT;
  const Grid = animated ? Stagger : 'div';
  const Cell = animated ? StaggerItem : tumble ? motion.div : 'div';

  return (
    <>
      <Grid
        className={gridClass(density, className)}
        // A grid that is already on screen should assemble; one further down
        // waits until you reach it rather than animating out of sight.
        {...(animated ? { whenVisible: true } : {})}
      >
        {items.map((item, i) => (
          <Cell
            key={item.id}
            {...(animated ? { index: i } : {})}
            {...(tumble
              ? {
                  initial: TUMBLE_IN,
                  whileInView: TUMBLE_REST,
                  viewport: { once: true, margin: '0px 0px -12% 0px' },
                  transition: {
                    type: 'spring' as const,
                    stiffness: 260,
                    damping: 28,
                    mass: 0.9,
                    delay: (i % density) * TUMBLE_LAG,
                  },
                  style: { transformPerspective: 1000 },
                }
              : {})}
            className="min-w-0"
          >
            <motion.div layoutId={`tile-${item.id}`}>
              <CollectibleTile
                item={item}
                owned={ownedIds.has(item.id)}
                density={density}
                priority={i < 2}
                short={Boolean(collection)}
                dimUnowned={Boolean(collection)}
                hideRarity={collection?.uniformRarity ?? false}
                price={isListed(item) ? listingPrice(item) : undefined}
                market={market?.(item)}
                selectable={selection?.active ?? false}
                selected={selection?.has(item.id) ?? false}
                fresh={isFresh(item.id)}
                onToggleSelected={() => selection?.toggle(item.id)}
                onClick={() => {
                  markInspected(item.id);
                  const state = market?.(item)?.state;
                  if (state === 'sniped' || state === 'wanted') {
                    setBidId(item.id);
                    return;
                  }
                  setOpenId(item.id);
                }}
              />
            </motion.div>
          </Cell>
        ))}
      </Grid>

      {bid ? (
        <MakeOfferSheet
          open
          onOpenChange={(next) => !next && setBidId(null)}
          collection={bid.collection}
          collectibleId={bid.id}
          floor={marketStats(bid.collection).floor}
          estimate={askingPrice(bid)}
        />
      ) : null}

      <AnimatePresence>
        {open && openCollection ? (
          <RevealedCard
            key={open.id}
            item={open}
            collection={openCollection}
            owned={ownedIds.has(open.id)}
            onClose={() => setOpenId(null)}
            onBuy={() => {
              acquire(accountId, [open.id]);
              onBuy?.(open);
            }}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

/**
 * Closes the card a beat after it is bought.
 *
 * A timer in its own component rather than an effect in the card: the card
 * re-renders on every spring frame of the celebration, and an effect with a
 * timeout in it next to that is one dependency change away from restarting the
 * clock forever.
 */
function GoHome({ after, onDone }: { after: number; onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, after);
    return () => window.clearTimeout(id);
  }, [after, onDone]);
  return null;
}

function RevealedCard({
  item,
  collection,
  owned,
  onClose,
  onBuy,
}: {
  item: Collectible;
  collection: Collection;
  owned: boolean;
  onClose: () => void;
  onBuy: () => void;
}) {
  const money = useMoney();
  const stats = marketStats(item.collection);
  const listed = isListed(item);
  // The sticker says "for sale" and the button charges it, so both have to be
  // the ask rather than the estimate. `askingPrice` is the valuation despite
  // the name; quoting it beside the word "buy" is how a screen ends up
  // charging a different number from the one it showed.
  const price = listed ? listingPrice(item) : askingPrice(item);
  const [zooming, setZooming] = useState(false);
  const [menu, setMenu] = useState(false);
  const router = useRouter();
  const [burning, setBurning] = useState(false);
  const [listing, setListing] = useState(false);
  const [filing, setFiling] = useState(false);
  const [wanters, setWanters] = useState(false);
  const account = useAccount();
  const wanted = useWanted();
  /**
   * Who is after this.
   *
   * Only worth computing on a card you hold — on somebody else's card the
   * answer is "you, maybe", which is the want button rather than this list.
   * Their half of the swap is drawn from the gaps in the sets you have
   * started, which is bounded; see `missingFor`.
   */
  const after = owned ? wantersOf(item.id, missingFor(account.ownedIds)) : [];
  const onList = wanted.has(item.id);
  const toggleShowcase = useApp((s) => s.toggleShowcase);
  const starred = Boolean(useApp((s) => s.showcase)[account.id]?.includes(item.id));
  // What this seller is currently asking, if anything — the button says so
  // rather than offering to list a thing that is already listed.
  const myListing = useApp((s) =>
    s.myListings.find((l) => l.accountId === s.activeAccountId && l.collectibleId === item.id),
  );
  // Somebody's asking price is on it — theirs if it is not yours, yours if it
  // is. Either way the card should say so without being opened further.
  const showPrice = Boolean(myListing) || (!owned && listed);
  const equip = useEquip();
  /**
   * Bought without leaving.
   *
   * Closing the card on purchase throws away the one thing the buyer wants to
   * look at, and answers "did that work?" by removing the evidence. The card
   * stays, takes a mark and a glow, and the row underneath becomes the row of
   * someone who owns it.
   */
  const [claimed, setClaimed] = useState(false);

  // Scrolling up puts the card back in the grid it grew out of, the same
  // gesture as dragging it down and the one a trackpad can actually make.
  // Accumulated rather than fired on the first notch, so a flick of the wheel
  // does not throw away the card you just opened.
  const pulled = useRef(0);
  useEffect(() => {
    if (zooming) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY >= 0) {
        pulled.current = 0;
        return;
      }
      pulled.current -= e.deltaY;
      if (pulled.current > 110) {
        pulled.current = 0;
        onClose();
      }
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [onClose, zooming]);

  return (
    <Tint stops={item.palette.stops} intensity={1}>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14 }}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 bg-black/55 backdrop-blur-xl"
        />

        <motion.div
          className="relative mx-auto flex h-full w-full max-w-md flex-col justify-center gap-5 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={0.35}
          onDragEnd={(_, info) => {
            if (info.offset.y > 110 || info.velocity.y > 520) onClose();
          }}
        >
          <Button
            variant="secondary"
            size="icon-xl"
            aria-label="Close"
            onClick={onClose}
            className="absolute top-[max(1rem,env(safe-area-inset-top))] right-5 z-10 bg-white/12 backdrop-blur-xl"
          >
            <X className="size-[1.1rem]" />
          </Button>

          <AnimatePresence>
            {claimed ? (
              <Confetti key="paper" seed={item.id} className="pointer-events-none fixed inset-0 z-20" />
            ) : null}
          </AnimatePresence>

          <motion.div
            layoutId={`tile-${item.id}`}
            // Quick: the grow out of the grid is a connection between two
            // things, and a connection you have to wait for stops being one.
            layout
            className="relative mx-auto w-full max-w-[17rem]"
            // The glow is on the wrapper rather than the card, so it reads as
            // light coming off the thing rather than as a border drawn on it.
            animate={
              claimed
                ? {
                    filter: [
                      'drop-shadow(0 0 0 rgba(161,255,139,0))',
                      'drop-shadow(0 0 34px rgba(161,255,139,0.85))',
                      'drop-shadow(0 0 18px rgba(52,211,153,0.45))',
                    ],
                  }
                : undefined
            }
            // Two speeds on one element: the grow out of the grid is a
            // connection between two things and has to be quick, while the
            // glow is the slow part that says the thing is now yours.
            transition={{
              layout: { type: 'spring', stiffness: 520, damping: 42, mass: 0.6 },
              filter: { duration: 1.2, times: [0, 0.3, 1], ease: 'easeOut' },
            }}
          >
            <div className="group/zoom relative block w-full">
              {/* Where the collectible ships geometry, the geometry is what
                  the card is. The still stays underneath as the poster and
                  the canvas fades over it, so the several megabytes arriving
                  are something nobody waits on. */}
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
              {/* On the market, and for how much. Top left, where nothing else
                  on the card lives, and applied at an angle so it reads as a
                  thing somebody stuck on rather than part of the artwork —
                  on the card, not over its edge. */}
              <AnimatePresence>
                {showPrice ? (
                  <motion.span
                    key="sticker"
                    className="absolute top-3 left-3 z-10"
                    initial={{ opacity: 0, scale: 0.4, rotate: -24 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.24 }}
                  >
                    <OnMarketSticker price={myListing?.price ?? price} mine={owned} />
                  </motion.span>
                ) : null}
              </AnimatePresence>

              {/* A button in its own right. On a flat card the whole picture
                  opens the viewer and this is decoration; on a 3D one the
                  picture is busy being dragged, so the only way in is here. */}
              <button
                type="button"
                aria-label="Look closer"
                onClick={() => setZooming(true)}
                className="absolute right-2.5 bottom-2.5 flex size-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xl transition-colors group-hover/zoom:bg-black/60"
              >
                <Expand className="size-[1.05rem]" />
              </button>

              {/* The mark lands on the artwork, where you are already looking.
                  A ring goes out underneath it so the landing has a moment. */}
              <AnimatePresence>
                {claimed ? (
                  <motion.span
                    key="yours"
                    initial={{ opacity: 0, scale: 0.5, y: -14, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, y: 0, rotate: -5 }}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 17,
                      delay: 0.12,
                    }}
                    // Half off the corner, like a sticker. Inside the frame
                    // it covers the one thing a card puts at the top: its name.
                    className="absolute -top-3 -left-2.5 flex items-center gap-1.5 rounded-full bg-brand py-1.5 pr-3.5 pl-2 text-primary-foreground shadow-[0_10px_30px_-10px_var(--brand-emerald)] ring-2 ring-[var(--tint-bg)]"
                  >
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full border-2 border-[var(--brand-mint)]"
                      initial={{ scale: 1, opacity: 0 }}
                      animate={{ scale: [1, 1.05, 1.9], opacity: [0, 0.8, 0] }}
                      transition={{
                        duration: 0.9,
                        delay: 0.18,
                        times: [0, 0.3, 1],
                        ease: 'easeOut',
                      }}
                    />
                    <Check className="size-4" strokeWidth={3} />
                    <span className="text-[0.82rem] font-bold">Yours</span>
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ delay: 0.05, duration: 0.22 }}
            className="rounded-[1.5rem] bg-[var(--tint-raised)]/90 p-4 backdrop-blur-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-display text-[1.25rem] leading-tight text-balance text-[var(--tint-foreground)]">
                  {item.shortName}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[0.76rem] text-[var(--tint-muted-foreground)]">
                  {item.rarityLabel ? (
                    <span className="rounded-full bg-[var(--tint-accent)] px-2 py-0.5 text-[0.65rem] font-bold text-[var(--tint-accent-foreground)]">
                      {item.rarityLabel}
                    </span>
                  ) : null}
                  <span className="tabular-nums">
                    {ordinal(item.rank)} of {formatCompact(collectionSize(collection))}
                  </span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[1.05rem] leading-none font-bold text-[var(--tint-foreground)] tabular-nums">
                  {formatBsv(listed || owned ? price : stats.floor)}
                </p>
                <p className="text-[0.7rem] text-[var(--tint-muted-foreground)] tabular-nums">
                  {formatUsd(usd(listed || owned ? price : stats.floor))}
                </p>
              </div>
            </div>

            {/* Who else is after it.
                A collector's second question about a card they hold is what it
                is worth, and the honest answer is who wants it — so the count
                sits on the card, and opening it shows what each of them is
                holding that you are missing. */}
            {after.length ? (
              <button
                type="button"
                onClick={() => setWanters(true)}
                className="mt-3 flex w-full items-center gap-2 rounded-2xl bg-[var(--tint-surface)] px-3 py-2 text-left transition-[filter] hover:brightness-110"
              >
                <span className="flex shrink-0 -space-x-2">
                  {after.slice(0, 3).map((who) => (
                    <Avatar key={who.handle} seed={who.handle} size={22} className="ring-2 ring-[var(--tint-raised)]" />
                  ))}
                </span>
                <span className="min-w-0 flex-1 truncate text-[0.76rem] font-semibold">
                  {after.length === 1 ? `${after[0].name} wants this` : `${after.length} collectors want this`}
                </span>
                {tradeable(after) ? (
                  <span className="shrink-0 rounded-full bg-[var(--tint-accent)] px-2 py-0.5 text-[0.62rem] font-bold text-[var(--tint-accent-foreground)]">
                    Swap
                  </span>
                ) : null}
                <ChevronRight className="size-3.5 shrink-0 text-[var(--tint-muted-foreground)]" />
              </button>
            ) : null}

            {/* `layout` on the row and on each child: the equip button is not
                there before the purchase and is after, and everything beside
                it should slide rather than jump to make room. */}
            <motion.div layout className="mt-3.5 flex gap-2">
              <AnimatePresence initial={false} mode="popLayout">
                {owned ? (
                  <motion.div
                    key="send"
                    layout
                    initial={{ opacity: 0, scale: 0.6, width: 0 }}
                    animate={{ opacity: 1, scale: 1, width: 'auto' }}
                    exit={{ opacity: 0, scale: 0.6, width: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  >
                    <Button
                      variant="secondary"
                      size="icon-xl"
                      className={cn(
                        'size-13 shrink-0 rounded-2xl bg-[var(--tint-surface)]',
                        // Knocks twice when it turns up after a purchase, and
                        // not at all on a card you already owned.
                        claimed && 'ping-once',
                      )}
                      aria-label="Send"
                      asChild
                    >
                      <Link href={`/send?item=${encodeURIComponent(item.id)}`}>
                        <ArrowUpRight className="size-[1.15rem]" />
                      </Link>
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="want"
                    layout
                    initial={{ opacity: 0, scale: 0.6, width: 0 }}
                    animate={{ opacity: 1, scale: 1, width: 'auto' }}
                    exit={{ opacity: 0, scale: 0.6, width: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  >
                    {/* The gesture that makes a want list exist at all. It
                        belongs on the card you are looking at and wishing you
                        had, not three screens away in a settings list. */}
                    <Button
                      variant="secondary"
                      size="icon-xl"
                      className={cn(
                        'size-13 shrink-0 rounded-2xl bg-[var(--tint-surface)]',
                        onList && 'text-[var(--brand-mint)]',
                      )}
                      aria-label={onList ? 'Off your want list' : 'Add to your want list'}
                      aria-pressed={onList}
                      onClick={() => {
                        wanted.toggle(item.id);
                        if (!onList)
                          toast.success('On your want list', {
                            description: `Whoever holds ${item.shortName} can come to you.`,
                          });
                      }}
                    >
                      <Heart className="size-[1.15rem]" fill={onList ? 'currentColor' : 'none'} />
                    </Button>
                  </motion.div>
                )}

                {/* One slot, two buttons. The brand button leaves upwards and
                    the tint one arrives from below, so the row reads as the
                    call to action being answered rather than swapped. */}
                <motion.div
                  key={owned ? 'own' : 'buy'}
                  layout
                  className="min-w-0 flex-1"
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                >
                  {owned ? (
                    <Button variant="tint" size="xl" className="w-full" onClick={() => setListing(true)}>
                      <Tag className="size-4" />
                      {myListing ? `Asking ${formatBsv(myListing.price)}` : 'List for sale'}
                    </Button>
                  ) : (
                    <Button
                      variant="brand"
                      size="xl"
                      className="w-full"
                      disabled={!listed}
                      onClick={() => {
                        onBuy();
                        setClaimed(true);
                      }}
                    >
                      <ShoppingBag className="size-4" />
                      {listed ? `Buy for ${money.price(price)}${money.fiatFirst ? '' : ' BSV'}` : 'Not for sale'}
                    </Button>
                  )}
                </motion.div>
              </AnimatePresence>
              <Button
                variant="secondary"
                size="icon-xl"
                className="size-13 rounded-2xl bg-[var(--tint-surface)]"
                aria-label="More actions"
                onClick={() => setMenu(true)}
              >
                <MoreHorizontal className="size-[1.15rem]" />
              </Button>
            </motion.div>
          </motion.div>

          <p className="text-center text-[0.68rem] text-white/45">
            {claimed ? 'Yours. Putting it back on the shelf' : 'Swipe down to close'}
          </p>
        </motion.div>

        {/* Long enough for the sticker to land and the paper to fall, short
            enough that nobody is waiting on it. Then back down into the grid,
            which is the half of the animation that was missing: the card grew
            out of a tile and had nowhere to go home to. */}
        {claimed ? <GoHome after={1800} onDone={onClose} /> : null}

        <AnimatePresence>{zooming ? <ZoomView item={item} onClose={() => setZooming(false)} /> : null}</AnimatePresence>

        <OverflowSheet
          open={menu}
          onOpenChange={setMenu}
          title={item.shortName}
          description={collection.name}
          actions={[
            {
              icon: ArrowUpRight,
              label: 'Open the full page',
              onSelect: () => router.push(`/collectible/${encodeURIComponent(item.id)}`),
            },
            ...(equip.canEquip(item)
              ? [
                  {
                    icon: equip.isWorn(item.id) ? UserRoundX : UserRound,
                    label: equip.isWorn(item.id) ? 'Take off as your picture' : 'Equip as your picture',
                    onSelect: () => equip.toggle(item),
                  },
                ]
              : []),
            ...(owned
              ? []
              : [
                  {
                    icon: onList ? HeartOff : Heart,
                    label: onList ? 'Off your want list' : 'Put it on your want list',
                    hint: onList ? undefined : 'Holders can offer it to you',
                    onSelect: () => wanted.toggle(item.id),
                  },
                ]),
            ...(owned
              ? [
                  {
                    // Folders are the one thing you can do with a card that
                    // the card view had no way to offer. The full page has
                    // had it all along, which made the card the lesser of two
                    // menus for no reason anybody chose.
                    icon: FolderPlus,
                    label: 'Add to folder',
                    onSelect: () => setFiling(true),
                  },
                ]
              : []),
            ...(owned
              ? [
                  {
                    // Same switch as the star on the full page: a favourite is
                    // a thing on the wall, not a private bookmark.
                    icon: starred ? StarOff : Star,
                    label: starred ? 'Remove from favourites' : 'Favourite',
                    hint: starred ? 'Takes it off your showcase' : 'Pins it to your public showcase',
                    onSelect: () => {
                      toggleShowcase(account.id, item.id);
                      toast.success(starred ? 'Off your showcase' : 'On your showcase', {
                        description: item.shortName,
                      });
                    },
                  },
                ]
              : []),
            ...(owned
              ? [
                  {
                    icon: Flame,
                    label: 'Burn it',
                    hint: 'Destroy it for good',
                    tone: 'destructive' as const,
                    onSelect: () => setBurning(true),
                  },
                ]
              : []),
          ]}
        />

        {after.length ? <WantersSheet open={wanters} onOpenChange={setWanters} item={item} wanters={after} /> : null}

        {owned ? (
          <>
            <AddToFolderSheet open={filing} onOpenChange={setFiling} collectibleIds={[item.id]} />
            <BurnSheet item={item} open={burning} onOpenChange={setBurning} onBurned={onClose} />
            <ListSheet item={item} open={listing} onOpenChange={setListing} />
          </>
        ) : null}
      </motion.div>
    </Tint>
  );
}

/** Whether anybody in this list can be swapped with rather than only sold to. */
function tradeable(wanters: { offering: unknown[] }[]): boolean {
  return wanters.some((w) => w.offering.length > 0);
}

/** A single thumbnail that opens the same card — for rails and search results. */
export function RevealThumb({
  item,
  owned,
  className,
  onOpen,
}: {
  item: Collectible;
  owned: boolean;
  className?: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn('relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl', className)}
    >
      <Image
        src={item.thumb}
        alt={item.name}
        fill
        sizes="112px"
        className={cn('object-cover', !owned && 'opacity-60 saturate-50')}
      />
    </button>
  );
}
