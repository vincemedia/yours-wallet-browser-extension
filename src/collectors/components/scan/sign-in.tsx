'use client';

import Link from '@/link';
import { toast } from 'sonner';
import { BadgeCheck, Check, Loader2, LockKeyhole, UserRound } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { SiteMark } from '@/components/shell/site-mark';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import type { Site } from '@/lib/data/sign-ins';
import type { LiveAccount } from '@/lib/use-account';

/**
 * The two screens either side of signing in to a website.
 *
 * The rule the whole thing is built around: you see who is asking, and what
 * they get, before anything is signed. So the review is a step rather than a
 * confirmation on top of the scanner, it is not skippable, and the only two
 * ways out of it are the two buttons at its foot. A third control in the
 * corner that does something subtly different is how somebody signs in by
 * accident.
 */

/** What a site gets, and what it does not. Three lines, in that order. */
const SHARES = [
  { icon: UserRound, text: 'Your handle and your picture' },
  { icon: BadgeCheck, text: 'Proof it is you, signed by this deck' },
  { icon: LockKeyhole, text: 'No access to your collectibles or your coins' },
];

export function SignInReview({
  site,
  account,
  signing,
  onConfirm,
  onCancel,
}: {
  site: Site;
  account: LiveAccount;
  signing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-col gap-6 px-4 pt-2">
      <div className="flex flex-col items-center gap-3 text-center">
        <SiteMark site={site} size={64} />
        <div>
          <h2 className="text-display text-[1.45rem] leading-tight text-balance">{site.name} wants you to sign in</h2>
          <p className="mt-0.5 font-mono text-[0.74rem] text-muted-foreground">{site.domain}</p>
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Signing in as
        </h3>
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
          <AccountAvatar account={account} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.92rem] font-semibold">{account.name}</span>
            <span className="block truncate font-mono text-[0.72rem] text-muted-foreground">{account.handle}</span>
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="px-0.5 text-[0.66rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          What it will see
        </h3>
        <ul className="flex flex-col gap-1.5">
          {SHARES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 rounded-2xl bg-surface p-3 text-[0.85rem]">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-background text-muted-foreground">
                <Icon className="size-4" />
              </span>
              <span className="text-pretty">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-2 pt-1">
        <Button variant="brand" size="xl" className="w-full" disabled={signing} onClick={onConfirm}>
          {signing ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing
            </>
          ) : (
            'Sign in'
          )}
        </Button>
        <Button
          variant="ghost"
          size="xl"
          className="w-full text-muted-foreground"
          disabled={signing}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function SignedIn({ site, account, onAgain }: { site: Site; account: LiveAccount; onAgain: () => void }) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 pt-8 text-center">
      <span className="relative">
        <SiteMark site={site} size={76} />
        <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-brand ring-4 ring-background">
          <Check className="size-4 text-primary-foreground" strokeWidth={3.5} />
        </span>
      </span>
      <div>
        <h2 className="text-display text-[1.6rem] leading-tight text-balance">You are in on {site.name}</h2>
        <p className="mt-1.5 text-[0.88rem] leading-relaxed text-pretty text-muted-foreground">
          Signed in as <span className="font-semibold text-foreground">{account.handle}</span>. Go back to the website
          and it will be waiting.
        </p>
      </div>

      <div className="mt-1 flex w-full max-w-xs flex-col gap-2">
        <Button variant="brand" size="xl" className="w-full" onClick={onAgain}>
          Scan another code
        </Button>
        <Button variant="ghost" size="xl" className="w-full" asChild>
          <Link href="/settings/sign-ins">Where else am I signed in?</Link>
        </Button>
      </div>
    </div>
  );
}

const ABOUT = [
  {
    h: 'No password, just your deck',
    p: 'Instead of making another account with another password, you prove who you are with the deck in your pocket. Same idea as the big sign-in buttons, except no big company sits in the middle and you own the key.',
  },
  {
    h: 'How it works',
    p: 'The site shows a code with a one-time puzzle in it. Your deck solves it by signing with its identity key, which never leaves this phone. The site checks that signature against your public key. If it matches, it is you.',
  },
  {
    h: 'What it gets',
    p: 'Your handle, and your picture if you share it. It never gets your recovery phrase, it cannot see a balance, and it cannot move a collectible. Signing in and signing a transfer are two different things, and this is the first one.',
  },
  {
    h: 'Why it is safer',
    p: 'There is no password to leak, guess or reuse, so a fake site has nothing to steal. You see exactly who is asking every single time, and one identity works everywhere that supports it.',
  },
];

export function AboutSignIn({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Signing in with a deck"
      description="Like the big sign-in buttons, except you hold the key."
    >
      <div className="flex flex-col gap-5 px-4 pb-6 text-[0.86rem] leading-relaxed">
        {ABOUT.map((section) => (
          <section key={section.h}>
            <h3 className="font-bold">{section.h}</h3>
            <p className="mt-1 text-pretty text-muted-foreground">{section.p}</p>
          </section>
        ))}
        <Button
          variant="secondary"
          size="xl"
          className="w-full"
          onClick={() => {
            onOpenChange(false);
            toast.success('Point it at the code', {
              description: 'A site shows one when you pick the wallet option.',
            });
          }}
        >
          Got it
        </Button>
      </div>
    </BottomSheet>
  );
}
