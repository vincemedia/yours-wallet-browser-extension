'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/link';
import { useRouter } from '@/navigation';
import { RotateCcw } from 'lucide-react';
import ReelGallery from '@/components/react-bits/reel-gallery';
import ScrollStack from '@/components/react-bits/scroll-stack';
import { AnimatedMark } from '@/components/brand/animated-mark';
import { YoursLogo } from '@/components/brand/logo';
import { IntroCard } from '@/components/onboarding/intro-card';
import { WelcomePile } from '@/components/onboarding/welcome-pile';
import { ScrollCue } from '@/components/onboarding/scroll-cue';
import { fadeOut } from '@/components/shell/route-fade';
import { Button } from '@/components/ui/button';
import { accountById, defaultAccountId } from '@/lib/data/accounts';
import { allCollectibles, getCollectible, getCollection } from '@/lib/data/collections';
import { useApp } from '@/lib/stores/app-store';
import { cn } from '@/lib/utils';

/**
 * The intro.
 *
 * Five cards you scroll through, each one a colour of its own carrying the one
 * line it has to make over a working sketch of the screen it is describing.
 * Scrolling is the whole interaction:
 * the cards stack and slide away under the next, the counter at the foot says
 * how far through you are, and past the last card the page keeps going
 * straight into the app rather than stopping at a button.
 *
 * It lets out on the Catalog. Somebody who has just been shown five cards
 * about collecting is somebody with nothing in a collection yet, and the front
 * door of an empty wallet should be everything there is to look at rather than
 * the shelf they have not filled.
 *
 * Artwork drifts behind the whole thing, pushed well back, and the sketches on
 * the cards are built out of real thumbnails from the real sets. A first run
 * that shows you the actual collection sells the product; a first run of
 * illustrated abstractions is a slideshow.
 *
 * The way out is deliberately below the last thing you read rather than being
 * the last thing you read. Watching the closing panel itself meant the app
 * left while that panel was still arriving — the line under the mark was
 * never on screen long enough to be read. Now the panel takes a full screen,
 * settles, and the trigger is a sentinel past the button: you leave by
 * scrolling *off* the end, which is a decision, not a side effect of reaching
 * it.
 */

const STEPS = [
  {
    collection: 'counterfeit-rares',
    eyebrow: 'Your shelf',
    tone: 'emerald',
    art: 'shelf',
    title: 'A wallet that knows what a collectible is',
    body: 'Most wallets show a list of hashes. This one lays your collectibles out the way you would on a table.',
  },
  {
    collection: 'patent-fortress',
    eyebrow: 'Finishing a set',
    tone: 'azure',
    art: 'gaps',
    title: 'A set is a thing to finish',
    body: 'The gaps sit beside what you hold. One tap says what closing them costs, cheapest first.',
  },
  {
    collection: 'grand-tardinians',
    eyebrow: 'Rarity',
    tone: 'violet',
    art: 'rarity',
    title: 'Rarity you can actually read',
    body: 'Every trait carries the share of the set that has it, measured from the mint rather than asserted.',
  },
  {
    collection: 'twetch',
    eyebrow: 'The market',
    tone: 'amber',
    art: 'trade',
    title: 'Buy, sell, swap',
    body: 'Floors, standing offers and a pile where a spare goes in and something else comes back.',
  },
  {
    collection: 'pixelious-sentinels',
    eyebrow: 'Your keys',
    tone: 'plum',
    art: 'keys',
    title: 'Your keys, your collectibles',
    body: 'Keep as many decks as you like under one phrase. Nothing moves out of any of them without you.',
  },
] as const;

/** Where the intro lets out. The Catalog: everything, before you own any. */
const LANDING = '/market';

export default function WelcomePage() {
  const router = useRouter();
  const setSeenIntro = useApp((s) => s.setSeenIntro);
  const [step, setStep] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [arrived, setArrived] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const exit = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  // What the default deck is holding, which is what the closing line claims.
  // Read from the catalogue rather than written into the copy: a number in a
  // sentence that the data can move out from under is a number that will be
  // wrong by the next commit.
  const loaded = (() => {
    const deck = accountById.get(defaultAccountId);
    const owns = deck?.owns ?? [];
    const sets = new Set(owns.map((id) => getCollectible(id)?.collection).filter(Boolean));
    return { items: owns.length, sets: sets.size };
  })();

  // A wide, varied slice: the reel wants more pictures than any one set has.
  const images = useMemo(
    () =>
      allCollectibles
        .filter((_, i) => i % 3 === 0)
        .slice(0, 48)
        .map((item) => item.thumb),
    [],
  );

  const cards = STEPS.map((s) => ({ ...s, set: getCollection(s.collection) })).filter((s) => s.set);

  // Fetched while you are still reading, so the dissolve is not holding on
  // black waiting for a route to build.
  useEffect(() => {
    router.prefetch(LANDING);
  }, [router]);

  // The closing panel, arriving. Its copy fades up once it is actually on
  // screen rather than being there all along behind the cards.
  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setArrived(true), { threshold: 0.5 });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const node = exit.current;
    if (!node) return;

    // Past the closing panel the page carries on into the app. The sentinel
    // sits below the button, so this fires only once you have scrolled the
    // whole panel by — and never on the momentum of arriving at it.
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || done.current) return;
        done.current = true;
        setLeaving(true);
        setSeenIntro(true);
        // Cover, then go, and the cover lifts on the other side. The wait is
        // the length of the dissolve, so the app is painted underneath it
        // rather than arriving into a half-faded screen.
        fadeOut();
        window.setTimeout(() => router.push(LANDING), 280);
      },
      // Not 1: the sentinel is the last thing in the document, so at the
      // bottom of the scroll its own rounding can leave it a fraction of a
      // pixel short of fully visible and the page never leaves. Nine tenths of
      // it is unambiguously "scrolled past the end".
      { threshold: 0.9 },
    );
    const arm = window.setTimeout(() => watch.observe(node), 700);
    return () => {
      window.clearTimeout(arm);
      watch.disconnect();
    };
  }, [router, setSeenIntro]);

  function skip() {
    done.current = true;
    setSeenIntro(true);
    setLeaving(true);
    fadeOut();
    window.setTimeout(() => router.push(LANDING), 280);
  }

  return (
    <div className="relative bg-background">
      {/* Fixed, so the artwork holds still behind cards that are moving — and
          so that being cut wider than the screen costs nothing: a fixed box is
          out of flow and adds no scrollable overflow however far it hangs off
          the side. The reel clips itself in any case. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 opacity-60">
        {/* The gallery's own root is `relative` with no intrinsic height, so
            without h-full it collapses and nothing renders behind the copy. */}
        <ReelGallery
          className="h-full"
          images={images}
          rows={3}
          rowHeight={190}
          speed={14}
          alternate
          grayscale={0}
          dim={0.45}
          fade={0.14}
          radius={18}
          interactive={false}
          backgroundColor="transparent"
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-background/40 via-background/70 to-background/95"
      />
      {/* 34rem across on a 24rem phone, and fixed, which is the only reason
          that is allowed: out of flow it hangs off both sides for free. */}
      <div
        aria-hidden
        className="pointer-events-none fixed -top-28 left-1/2 z-0 size-[34rem] -translate-x-1/2 rounded-full opacity-70"
        style={{
          background: 'radial-gradient(circle, rgba(52,211,153,0.28) 0%, rgba(1,1,1,0) 70%)',
        }}
      />

      <header className="fixed inset-x-0 top-0 z-30 mx-auto flex w-full max-w-md items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <YoursLogo className="h-7" />
        <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={skip}>
          Skip
        </Button>
      </header>

      <ScrollStack
        className="relative z-10"
        variant="stack"
        scrollLength={0.85}
        cardWidth={420}
        cardHeight={0.62}
        borderRadius={30}
        peek={22}
        scaleStep={0.06}
        blur={5}
        dim={0.34}
        depth={3}
        showProgress
        showCounter={false}
        onIndexChange={setStep}
      >
        {cards.map((card, i) => (
          <IntroCard
            key={card.collection}
            collection={card.set!}
            title={card.title}
            body={card.body}
            tone={card.tone}
            art={card.art}
            eyebrow={card.eyebrow}
            step={i + 1}
            steps={cards.length}
            // The copy is set as the card is arrived at, so the first thing
            // the scroll does is write the sentence.
            active={i === step}
          />
        ))}
      </ScrollStack>

      {/* The way out. A whole screen, so arriving parks it in the middle
          rather than clipping it at the fold. */}
      <section
        ref={panel}
        className="relative z-10 flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center"
      >
        {/* The artwork is still drifting past behind this, and a mark, three
            lines and a row of faces sitting straight on top of it is two
            pictures fighting. A soft black disc puts the copy on something.

            Clipped to the panel, unlike the fixed layers behind it: this one
            is absolutely positioned, which does count towards the document's
            width, so 34rem of it on a 24rem phone was 77px of sideways
            scroll. `pointer-events-none` stops it catching a tap, not a
            drag. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className={cn(
              'absolute top-1/2 left-1/2 h-[38rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-[var(--dur-slow)]',
              arrived ? 'opacity-100' : 'opacity-0',
            )}
            style={{
              background:
                'radial-gradient(closest-side, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.62) 42%, rgba(0,0,0,0.28) 68%, rgba(0,0,0,0) 100%)',
            }}
          />
        </div>
        <div
          className={cn(
            'flex flex-col items-center gap-5 transition-[opacity,transform] duration-[var(--dur-slow)] ease-[var(--ease-out-soft)]',
            arrived ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
          )}
        >
          <AnimatedMark className="h-16" cycle="2.6s" id="intro-exit" label="" />
          <p className="text-display text-[1.6rem] leading-tight text-balance">
            {leaving ? 'Opening the catalog' : 'Welcome to Yours'}
          </p>
          <p className="max-w-[17rem] text-[0.95rem] leading-relaxed text-pretty text-foreground">
            Your keys stay on this phone. {loaded.items} collectibles across {loaded.sets} sets to browse.
          </p>

          {/* The last thing before the button is not a feature, it is the
              company. A collecting app with nobody in it is a spreadsheet, and
              the faces arriving one at a time say more about what this is for
              than another sentence would. */}
          <WelcomePile />
          <Button variant="brand" size="xl" className="w-full max-w-xs" onClick={skip}>
            Start browsing
          </Button>
          {/* The one way back. Everything else on this page goes forwards
              into a wallet with three decks already in it, which is no use at
              all to somebody arriving with twelve words and a dead phone. */}
          <Button
            variant="ghost"
            size="lg"
            className="-mt-2 w-full max-w-xs rounded-full text-muted-foreground"
            asChild
          >
            <Link href="/restore">
              <RotateCcw className="size-4" />I already have twelve words
            </Link>
          </Button>
          <p className="text-[0.74rem] text-muted-foreground">Scroll to enter</p>
        </div>
      </section>

      {/* Scrolling off the end is the other way out. Below the button, and
          only armed once the panel has had a moment, so the flick that got you
          here cannot carry you through it. */}
      {/* Sized in the stable unit like the stack above it: a sentinel that
          grows and shrinks as the address bar comes and goes is a sentinel
          whose "nine tenths visible" moves under the observer watching it. */}
      <div ref={exit} aria-hidden style={{ height: 'calc(var(--vh-stable) * 45)' }} />

      <ScrollCue visible={step === 0 && !leaving} />
    </div>
  );
}
