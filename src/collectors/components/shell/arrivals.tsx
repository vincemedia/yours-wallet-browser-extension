'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { ArrivalToast } from '@/components/shell/arrival-toast';
import { nextArrival } from '@/lib/arrivals';
import { useApp, useDeckListings } from '@/lib/stores/app-store';
import { usePhaseStore } from '@/lib/stores/phase-store';
import { useAccount } from '@/lib/use-account';

/**
 * Things turning up.
 *
 * Mounted once, inside the app shell, so it is running on whatever screen you
 * happen to be on and never on the intro or somebody's public showcase. It
 * draws nothing: it is a clock with a seeded sequence behind it.
 *
 * The pacing is the whole design. Too fast and the wallet is a slot machine;
 * too slow and nobody sees one. The first lands about half a minute in — long
 * enough to be somewhere rather than still arriving — and the rest are a
 * couple of minutes apart, with a hard stop after a handful so a window left
 * open all afternoon is not a wallet full of gifts from strangers.
 *
 * Nothing fires while the tab is in the background. An arrival nobody watched
 * is a notification that was already there when they came back, which is the
 * thing this exists to stop being the only kind.
 *
 * Silent, and it has to be: every sound in this app is started by a tap, which
 * is the only reason none of them are blocked as autoplay. A noise nobody
 * asked for is the fastest way to a muted tab.
 */

/** When the first one lands, and the gap between the rest. Milliseconds. */
const FIRST = 32_000;
const GAP = [95_000, 190_000] as const;
/** A session's worth. Past this the wallet goes quiet until a reload. */
const MOST = 5;

export function Arrivals() {
  const account = useAccount();
  const arrive = useApp((s) => s.arrive);
  const listings = useDeckListings();
  const on = usePhaseStore((s) => s.arrivals);
  const empty = usePhaseStore((s) => s.emptyDeck);

  /**
   * What the clock needs, without the clock restarting every time any of it
   * changes. A timer in a dependency array that includes the holdings is a
   * timer reset by its own arrival, which therefore never fires twice.
   *
   * Written in an effect rather than in the body: a ref assigned during render
   * is one the compiler refuses, and this one is only ever read at the far end
   * of a timeout anyway.
   */
  const scene = useRef({ account, listings, arrive });
  useEffect(() => {
    scene.current = { account, listings, arrive };
  });

  useEffect(() => {
    if (!on || empty) return;

    let sent = 0;
    let timer = 0;

    const schedule = (wait: number) => {
      timer = window.setTimeout(run, wait);
    };

    const run = () => {
      // Out of sight is out of mind: wait for the tab to come back rather
      // than spending one of the five on an empty room.
      if (document.visibilityState !== 'visible') {
        schedule(20_000);
        return;
      }

      const { account: deck, listings: up, arrive: apply } = scene.current;
      const arrival = nextArrival(sent, {
        deckId: deck.id,
        owned: deck.ownedIds,
        listings: up.map((l) => ({ collectibleId: l.collectibleId, price: l.price })),
      });

      if (arrival) {
        apply(deck.id, arrival);
        toast.custom(() => <ArrivalToast arrival={arrival} />, { duration: 7000 });
        sent += 1;
      }

      if (sent < MOST) {
        schedule(GAP[0] + Math.random() * (GAP[1] - GAP[0]));
      }
    };

    schedule(FIRST);
    return () => window.clearTimeout(timer);
  }, [on, empty]);

  return null;
}
