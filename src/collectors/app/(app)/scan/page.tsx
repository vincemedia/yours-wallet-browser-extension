'use client';
import { useScreenTimeout } from '@/lib/use-screen-timeout';

import { useEffect, useState } from 'react';
import Image from '@/image';
import { toast } from 'sonner';
import Link from '@/link';
import { Check, ChevronRight, QrCode, ScanLine, Ticket, X } from 'lucide-react';
import { ClaimedToast } from '@/components/collectible/claim-toast';
import { AboutSignIn, SignInReview, SignedIn } from '@/components/scan/sign-in';
import { Scanner } from '@/components/shell/scanner';
import { Screen } from '@/components/shell/screen';
import { Tint } from '@/components/tint';
import { Button } from '@/components/ui/button';
import { getCollectible, getCollection } from '@/lib/data/collections';
import { siteToSignIn, type Site } from '@/lib/data/sign-ins';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { useSignIns } from '@/lib/use-sign-ins';
import type { Collectible } from '@/lib/types';
import { cn } from '@/lib/utils';

type Mode = 'idle' | 'scanning' | 'claim' | 'redeem' | 'review' | 'signing' | 'signed';

/**
 * One camera, three codes.
 *
 * A code on a website signs you in to it. A code from an issuer hands you
 * something. A code at a door spends a pass you already hold. These used to be
 * two screens reached from two buttons sitting side by side in the same
 * header, which is one scanner too many: whichever you pressed, the next thing
 * you saw was a picture of a camera.
 *
 * So one screen, and the choice is made underneath the frame rather than by
 * the app guessing. Guessing is the part that cannot be got wrong quietly: a
 * scanner that decides for you is a scanner that will one day decide you meant
 * to sign in to something.
 *
 * Signing in leads, because it is the one you will have come from another
 * device to do, and the other two start from something already in your hand.
 *
 * The camera is a still. This is a prototype, and a real getUserMedia stream
 * that fails on the desktop it is demonstrated on is worse than an honest
 * photograph.
 */
export default function ScanPage() {
  const later = useScreenTimeout();
  // Keep the scanner's Open action from covering the next screen's toolbar.
  useEffect(
    () => () => {
      toast.dismiss('scan-claim');
    },
    [],
  );
  const account = useAccount();
  const acquire = useApp((s) => s.acquire);
  const { ids, signIn } = useSignIns();
  const [mode, setMode] = useState<Mode>('idle');
  const [found, setFound] = useState<Collectible | null>(null);
  const [site, setSite] = useState<Site | null>(null);
  const [about, setAbout] = useState(false);

  const decks = useLiveAccounts();
  const parcels = useApp((s) => s.parcels);
  const used = useApp((s) => s.log);
  const redeemPass = useApp((s) => s.redeemPass);
  const redeemable = [...account.ownedIds]
    .map(getCollectible)
    .find((i) => i?.kind && i.status === 'valid' && !used.some((e) => e.kind === 'redeem' && e.collectibleId === i.id));
  // Flexfolio starts with the entire first set. Keep other decks and sealed
  // gifts out of the pool, even when the current deck has finished a set.
  const held = new Set([...decks.flatMap((d) => [...d.ownedIds]), ...Object.values(parcels).flat()]);
  const claimable = ['counterfeit-rares', 'champions', 'grand-tardinians']
    .flatMap((slug) => getCollection(slug)?.items ?? [])
    .find((i) => !held.has(i.id));

  function scan(next: 'claim' | 'redeem' | 'signin') {
    setMode('scanning');
    later(() => {
      if (next === 'signin') {
        setSite(siteToSignIn(ids));
        setMode('review');
        return;
      }
      const result = next === 'redeem' ? redeemable : claimable;
      if (!result) {
        reset();
        return;
      }
      setFound(result);
      setMode(next);
    }, 1400);
  }

  function reset() {
    setMode('idle');
    setFound(null);
    setSite(null);
  }

  /* --------------------------------------------------- the sign-in branch */
  if ((mode === 'review' || mode === 'signing') && site) {
    return (
      <Screen title="Sign in" eyebrow={site.domain}>
        <SignInReview
          site={site}
          account={account}
          signing={mode === 'signing'}
          onCancel={reset}
          onConfirm={() => {
            setMode('signing');
            later(() => {
              signIn(site.id);
              setMode('signed');
            }, 1100);
          }}
        />
      </Screen>
    );
  }

  if (mode === 'signed' && site) {
    return (
      <Screen back="/coins" title="Signed in" eyebrow={site.domain}>
        <SignedIn site={site} account={account} onAgain={reset} />
      </Screen>
    );
  }

  return (
    <Screen back title="Scan" eyebrow={`As ${account.name}`}>
      <div className="flex flex-col gap-4 px-4 pt-2">
        <Scanner
          scanning={mode === 'scanning'}
          markId="scan-grow"
          label={<span className="text-[0.82rem] font-semibold">Pick what you are scanning</span>}
        />

        {mode === 'idle' || mode === 'scanning' ? (
          <div className="flex flex-col gap-2">
            <Button
              variant="brand"
              size="xl"
              className="w-full"
              disabled={mode === 'scanning'}
              onClick={() => scan('signin')}
            >
              <ScanLine className="size-4" />
              Sign in to a site
            </Button>
            <Button
              variant="secondary"
              size="xl"
              className="w-full"
              disabled={mode === 'scanning' || !claimable}
              onClick={() => scan('claim')}
            >
              <QrCode className="size-4" />
              {claimable ? 'Claim a collectible' : 'No new collectibles to claim'}
            </Button>
            <Button
              variant="secondary"
              size="xl"
              className="w-full"
              disabled={mode === 'scanning' || !redeemable}
              onClick={() => scan('redeem')}
            >
              <Ticket className="size-4" />
              {redeemable ? 'Redeem at the door' : 'No passes to redeem'}
            </Button>

            {/* Three sentences for three codes, in the order of the buttons.
                Said once here rather than as three hints under three buttons,
                which is the same words at three times the height. */}
            <p className="mt-1 text-center text-[0.76rem] leading-snug text-balance text-muted-foreground">
              A code on a website signs you in. A code from an issuer hands you something. A code at a door spends a
              pass you already hold.
            </p>

            <div className="mt-1 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setAbout(true)}
                className="text-[0.76rem] font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                What is signing in with a deck?
              </button>
              {ids.length ? (
                <Link
                  href="/settings/sign-ins"
                  className="flex items-center gap-0.5 text-[0.76rem] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  {ids.length} signed in
                  <ChevronRight className="size-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {(mode === 'claim' || mode === 'redeem') && found ? (
          <Result
            item={found}
            mode={mode}
            onDone={() => {
              if (mode === 'claim') {
                acquire(account.id, [found.id]);
                // With a way straight into it: a claim that leaves you on the
                // scanner has given you something you then have to find.
                toast.custom(() => <ClaimedToast item={found} />, { id: 'scan-claim', duration: 7000 });
              } else {
                redeemPass(account.id, found.id);
                toast.success('Redeemed', { description: found.venue });
              }
              setMode('idle');
              setFound(null);
            }}
            onCancel={() => {
              setMode('idle');
              setFound(null);
            }}
          />
        ) : null}
      </div>

      <AboutSignIn open={about} onOpenChange={setAbout} />
    </Screen>
  );
}

function Result({
  item,
  mode,
  onDone,
  onCancel,
}: {
  item: Collectible;
  mode: 'claim' | 'redeem';
  onDone: () => void;
  onCancel: () => void;
}) {
  const collection = getCollection(item.collection);
  return (
    <Tint stops={item.palette.stops} intensity={1}>
      <div className="rounded-[1.5rem] bg-[var(--tint-raised)] p-4">
        <div className="flex items-center gap-3.5">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
            <Image src={item.thumb} alt="" fill sizes="64px" className="object-cover" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.68rem] text-[var(--tint-muted-foreground)]">
              {mode === 'claim' ? 'Ready to claim' : 'Valid at the door'}
            </p>
            <p className="truncate text-[1.05rem] leading-tight font-bold text-[var(--tint-foreground)]">
              {item.shortName}
            </p>
            <p className="truncate text-[0.74rem] text-[var(--tint-muted-foreground)]">
              {item.venue ?? collection?.name}
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Button
            variant="secondary"
            size="icon-xl"
            className={cn('size-13 rounded-2xl bg-[var(--tint-surface)]')}
            aria-label="Cancel"
            onClick={onCancel}
          >
            <X className="size-[1.1rem]" />
          </Button>
          <Button variant="brand" size="xl" className="flex-1" onClick={onDone}>
            <Check className="size-4" />
            {mode === 'claim' ? 'Claim it' : 'Redeem'}
          </Button>
        </div>
      </div>
    </Tint>
  );
}
