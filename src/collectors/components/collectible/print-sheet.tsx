'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Download } from 'lucide-react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { collectionSize, getCollection } from '@/lib/data/collections';
import { traitStats } from '@/lib/data/collections';
import { formatBsv, formatDate } from '@/lib/format';
import { historyFor } from '@/lib/provenance';
import { savePrintSheet } from '@/lib/print';
import { renderSheet, type CardBack, type Face, type SheetId, type SheetInput } from '@/lib/binder-sheet';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Putting it on paper.
 *
 * A collector's shelf is a binder, and until now the only thing this app could
 * print was a recovery card. One sheet for both of the things worth printing:
 * nine to a page for a folder or a set, front and back for a single card.
 *
 * The preview is the document itself in an iframe, at the size it will come
 * out at, because a drawing of a printout is a drawing. Same trick the seed
 * card uses, and the same reason: what is on screen is what comes out.
 */

const WHAT: Record<SheetId, { name: string; blurb: string }> = {
  binder: {
    name: 'Binder page',
    blurb: 'Nine to a page, cut to 63 by 88mm. The sheet every pocket page takes.',
  },
  card: {
    name: 'Card, both sides',
    blurb: 'One card at trading size, with the traits and the provenance on the back.',
  },
};

export function PrintSheet({
  open,
  onOpenChange,
  items,
  title,
  deck,
  owned = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is going on the page, in the order it will be laid out. */
  items: Collectible[];
  /** What this pile is called: a folder, a set, the card itself. */
  title: string;
  deck: string;
  /** Whether the chain of custody should end with you. */
  owned?: boolean;
}) {
  const single = items.length === 1;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0);
  const [kind, setKind] = useState<SheetId>(single ? 'card' : 'binder');
  const [busy, setBusy] = useState(false);

  const input = sheetInput(items, { title, deck, owned, kind: single ? kind : 'binder' });
  const pages = Math.max(1, Math.ceil(items.length / 9));
  const chosen = single ? kind : 'binder';

  /**
   * A4 is a fixed 794 CSS pixels wide and the column is whatever it is, so the
   * preview is measured and scaled rather than reflowed. `calc(100cqw / 794)`
   * divides a length by a number and hands back a length; `scale()` wants a
   * ratio.
   *
   * Hung off a callback ref rather than a mount effect. A shut sheet renders
   * no children at all and the drawer puts them up in a commit of its own, so
   * an effect that reads a ref when `open` flips finds nothing there and the
   * scale stays at zero for the life of the screen.
   */
  useEffect(() => {
    if (!box) return;
    const measure = () => setScale(box.clientWidth / 794);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [box]);

  async function run() {
    setBusy(true);
    try {
      await savePrintSheet(renderSheet(chosen, input), title);
    } catch {
      toast.error('Could not save the printable sheet');
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Print"
      description={
        single ? items[0]?.name : `${items.length} collectible${items.length === 1 ? '' : 's'} from ${title}`
      }
    >
      {single ? (
        <div className="grid grid-cols-2 gap-2">
          {(['card', 'binder'] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
              className={cn(
                'flex flex-col gap-1 rounded-2xl p-3.5 text-left transition-colors',
                kind === id ? 'bg-brand text-primary-foreground' : 'bg-surface',
              )}
            >
              <span className="text-[0.88rem] font-bold">{WHAT[id].name}</span>
              <span
                className={cn(
                  'text-[0.7rem] leading-snug text-pretty',
                  kind === id ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {WHAT[id].blurb}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {/* The document itself, at the size it comes out at. A drawing of a
          printout is a drawing. */}
      <div ref={setBox} className="w-full overflow-hidden rounded-2xl bg-white">
        <div style={{ height: 1123 * scale }}>
          <iframe
            key={`${chosen}-${items.length}-${title}`}
            title="Print preview"
            srcDoc={renderSheet(chosen, input)}
            className="origin-top-left border-0"
            style={{ width: 794, height: 1123, transform: `scale(${scale})` }}
            scrolling="no"
          />
        </div>
      </div>

      <p className="px-1 text-center text-[0.72rem] text-pretty text-muted-foreground">
        {chosen === 'binder'
          ? `${pages} ${pages === 1 ? 'sheet' : 'sheets'} of A4 · cut marks on every card`
          : 'One sheet of A4 · trim both and sleeve them back to back'}
        <br />
        Open the downloaded HTML file in your browser and choose Print.
      </p>

      <Button variant="brand" size="xl" className="mt-1 w-full" disabled={busy || !items.length} onClick={run}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {busy ? 'Preparing file' : 'Save printable sheet'}
      </Button>
    </BottomSheet>
  );
}

/** Everything the document needs, pulled out of the catalogue once. */
function sheetInput(
  items: Collectible[],
  opts: { title: string; deck: string; owned: boolean; kind: SheetId },
): SheetInput {
  const faces: Face[] = items.map((item) => {
    const collection = getCollection(item.collection);
    return {
      id: item.id,
      name: item.name,
      shortName: item.shortName,
      set: collection?.name ?? item.collection,
      image: item.image,
      width: item.width,
      height: item.height,
      rarity: item.rarityLabel,
      rank: item.rank,
      size: collection ? collectionSize(collection) : items.length,
      mintNumber: item.mintNumber,
      stops: [...item.palette.stops],
    };
  });

  return {
    faces,
    deck: opts.deck,
    title: opts.title,
    date: new Date().toISOString().slice(0, 10),
    back: opts.kind === 'card' && items[0] ? backFor(items[0], opts.owned) : undefined,
  };
}

function backFor(item: Collectible, owned: boolean): CardBack {
  const collection = getCollection(item.collection);
  // Measured shares where the set has them, which is the only honest version
  // of "how rare is this" and the number the app already shows.
  const stats = traitStats(item.collection);
  const shareOf = (name: string, value: string) =>
    stats.find((s) => s.name === name && s.value === value)?.share ?? null;

  return {
    traits: item.traits.map((t) => ({
      name: t.name,
      value: String(t.value),
      share: shareOf(t.name, String(t.value)),
    })),
    // The same words the screen uses. A card whose back disagrees with the
    // page it was printed from is the one thing provenance cannot do.
    history: historyFor(item, owned).map((e) => ({
      when: formatDate(e.at),
      what: e.kind === 'mint' ? 'Minted' : e.kind === 'redeem' ? 'Redeemed' : 'Acquired',
      who: e.who,
      price: e.price ? `${formatBsv(e.price)} BSV` : undefined,
    })),
    held: owned,
    outpoint: item.id,
    issuer: item.issuer ?? collection?.name ?? null,
    released: collection?.released ?? null,
  };
}
