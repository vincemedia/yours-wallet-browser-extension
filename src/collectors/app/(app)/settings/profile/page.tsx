'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Globe, Lock, Pencil, Users } from 'lucide-react';
import { AccountAvatar } from '@/components/avatar';
import { rarityPaint } from '@/components/collectible/trait-mark';
import { AvatarSheet } from '@/components/settings/avatar-sheet';
import { Screen } from '@/components/shell/screen';
import { Button } from '@/components/ui/button';
import { getCollectible } from '@/lib/data/collections';
import { useAccount } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Profile.
 *
 * The picture is three things in order of preference: one you uploaded, a
 * collectible you hold and have nominated, or the generated mark. The mark is
 * the floor rather than the policy — it is instantly distinguishable at every
 * size the app draws it at, so a collector who has picked nothing still looks
 * like somebody.
 *
 * The line under it says what the picture currently is rather than reciting a
 * fact about key derivation, which was true of only one of the three cases and
 * was not the interesting part of that one either.
 */

const VISIBILITY = [
  {
    id: 'public',
    icon: Globe,
    label: 'Public',
    body: 'Anyone can find this profile and see what is in it.',
  },
  {
    id: 'friends',
    icon: Users,
    label: 'Collectors you follow',
    body: 'Only people you follow can see the collection.',
  },
  {
    id: 'private',
    icon: Lock,
    label: 'Private',
    body: 'Nobody but you. Trading still works, and the other side sees only what you offer.',
  },
] as const;

export default function ProfilePage() {
  const account = useAccount();
  const [name, setName] = useState(account.name);
  const [visibility, setVisibility] = useState<string>('public');
  const [picking, setPicking] = useState(false);
  const worn = account.avatarItem ? getCollectible(account.avatarItem) : undefined;
  const tier = !account.avatarImage && worn?.rarityLabel ? rarityPaint(worn.rarityLabel) : null;

  return (
    <Screen back="/settings" title="Profile" eyebrow={account.handle}>
      <div className="flex flex-col gap-5 px-4 pt-2">
        <div className="flex flex-col items-center gap-3 rounded-[1.6rem] bg-surface p-5">
          <button
            type="button"
            onClick={() => setPicking(true)}
            aria-label="Change your picture"
            className="relative rounded-full transition-transform active:scale-[0.97]"
          >
            {/* The tier's ring is the accent when there is one. Two rings
                round one picture is a target, not a frame. */}
            <AccountAvatar account={account} size={88} className={cn(!tier && 'ring-2 ring-[var(--brand-mint)]')} />
            <span className="absolute right-0 bottom-0 grid size-7 place-items-center rounded-full bg-brand text-primary-foreground ring-3 ring-surface">
              <Pencil className="size-3.5" />
            </span>
          </button>
          <p className="text-center text-[0.76rem] text-balance text-muted-foreground">
            {account.avatarImage ? (
              'Your own picture. It shows wherever this deck does.'
            ) : worn ? (
              <>
                Wearing <span className="font-semibold text-foreground">{worn.name}</span>. It shows wherever this deck
                does.
              </>
            ) : (
              'Generated for this deck. Tap to wear something you hold instead.'
            )}
          </p>
        </div>

        <label className="flex flex-col gap-2">
          <span className="px-0.5 text-[0.78rem] font-medium text-muted-foreground">Display name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={25}
            className="h-13 w-full rounded-2xl bg-surface px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </label>

        <section className="flex flex-col gap-2">
          <h2 className="px-0.5 text-[0.95rem] font-bold">Who can see this collection</h2>
          {VISIBILITY.map((option) => {
            const Icon = option.icon;
            const active = visibility === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setVisibility(option.id)}
                className={cn(
                  'flex items-start gap-3 rounded-2xl p-3.5 text-left transition-colors',
                  active ? 'bg-accent' : 'bg-surface hover:bg-secondary',
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.92rem] font-semibold">{option.label}</span>
                  <span className="block text-[0.74rem] text-pretty text-muted-foreground">{option.body}</span>
                </span>
                <span
                  className={cn(
                    'mt-1 size-4 shrink-0 rounded-full border-2',
                    active ? 'border-[var(--brand-mint)] bg-brand' : 'border-border',
                  )}
                />
              </button>
            );
          })}
        </section>

        <Button
          variant="brand"
          size="xl"
          className="w-full"
          onClick={() => toast.success('Profile saved', { description: name })}
        >
          Save
        </Button>
      </div>

      <AvatarSheet open={picking} onOpenChange={setPicking} />
    </Screen>
  );
}
