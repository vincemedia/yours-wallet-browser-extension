'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Check, ImageUp, Loader2, Sparkles } from 'lucide-react';
import Image from '@/image';
import { Avatar, AccountAvatar } from '@/components/avatar';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/stores/app-store';
import { useAccount, useOwnedItems } from '@/lib/use-account';
import { useEquip } from '@/lib/use-equip';
import { cn } from '@/lib/utils';

/**
 * Picking a face.
 *
 * Three ways, in the order the product believes in them. A collectible you
 * hold is first and gets the room, because it is the only one of the three
 * that is a claim anybody can check and it is the whole premise of a
 * collectible-first wallet. A picture of your own is second, because people
 * want one and refusing to offer it does not stop them wanting it. The marble
 * is last and is always there, because it is what "no picture" looks like.
 *
 * Only what this deck holds is offered. A profile picture is a claim about
 * ownership and a wallet should not help anybody make a false one, so an item
 * sold out of the deck takes its own picture off on the way out — which the
 * store already does.
 */

/** What an uploaded picture is squared down to before it is stored. */
const EDGE = 256;

/**
 * A file, as a small square data URL.
 *
 * Only the thumbnail stays in the demo's in-memory store.
 *
 * Cropped from the middle, because the picture is always drawn in a circle and
 * letterboxing a face into one looks like a mistake.
 */
async function square(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = EDGE;
  canvas.height = EDGE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, EDGE, EDGE);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.85);
}

export function AvatarSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const account = useAccount();
  const owned = useOwnedItems();
  const equip = useEquip();
  const setAvatar = useApp((s) => s.setAvatar);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const uploaded = Boolean(account.avatarImage);

  async function take(picked: File | undefined) {
    if (!picked) return;
    setBusy(true);
    try {
      setAvatar(account.id, await square(picked));
      toast.success('That is your picture now', {
        description: `${account.name} is wearing it everywhere.`,
      });
      onOpenChange(false);
    } catch {
      toast.error('That image would not open', {
        description: 'Try a JPEG, PNG or webp.',
      });
    } finally {
      setBusy(false);
      // So picking the same file twice in a row still fires a change.
      if (file.current) file.current.value = '';
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Your picture"
      description="Wear something you hold, or use one of your own"
      className="h-[86dvh]"
    >
      <div className="flex flex-col gap-5 px-4 pb-6">
        {/* What it looks like right now, and the two ways off it. */}
        <div className="flex items-center gap-3.5 rounded-[1.4rem] bg-surface p-3.5">
          <AccountAvatar account={account} size={56} />
          <div className="min-w-0 flex-1">
            <p className="text-[0.9rem] font-semibold">{account.name}</p>
            <p className="truncate text-[0.74rem] text-muted-foreground">
              {uploaded ? 'Your own picture' : equip.worn ? 'Wearing a card' : "The deck's mark"}
            </p>
          </div>
          {uploaded || equip.worn ? (
            <Button
              variant="secondary"
              size="sm"
              className="h-9 shrink-0 rounded-full px-3.5"
              onClick={() => {
                setAvatar(account.id, null);
                // Taking a card off already announces itself, with the swap
                // drawn out. Saying it twice is two toasts for one decision.
                const item = equip.worn ? owned.find((i) => i.id === equip.worn) : undefined;
                if (item) equip.toggle(item);
                else toast.success('Back to the mark', { description: account.name });
                onOpenChange(false);
              }}
            >
              <Sparkles className="size-3.5" />
              Use the mark
            </Button>
          ) : null}
        </div>

        {/* A picture of your own. Second, and said plainly: it is a picture,
            not a thing anybody can verify. */}
        <section className="flex flex-col gap-2">
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => take(e.target.files?.[0])}
          />
          <Button
            variant="secondary"
            size="xl"
            className="w-full"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Reading it
              </>
            ) : (
              <>
                <ImageUp className="size-4" />
                {uploaded ? 'Pick a different picture' : 'Upload a picture'}
              </>
            )}
          </Button>
          <p className="px-1 text-[0.72rem] text-pretty text-muted-foreground">
            Squared off and kept on this device. Anybody can upload anything, so a picture is only a picture. A
            collectible is one you hold.
          </p>
        </section>

        {/* The one the product actually believes in, so it gets the room. */}
        <section className="flex min-h-0 flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h3 className="text-[0.95rem] font-bold">From your collection</h3>
            <p className="text-[0.72rem] text-muted-foreground tabular-nums">{owned.length} to choose from</p>
          </div>

          {owned.length ? (
            <div className="grid grid-cols-4 gap-2">
              {owned.map((item) => {
                const worn = equip.isWorn(item.id) && !uploaded;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={worn}
                    onClick={() => {
                      // An upload sits in front of everything, so putting a
                      // card on has to take it off or nothing visible happens.
                      if (uploaded) setAvatar(account.id, null);
                      equip.toggle(item);
                      onOpenChange(false);
                    }}
                    className="group relative block w-full min-w-0"
                    title={item.shortName}
                  >
                    {/* The crop, not the card. A picture is always drawn
                        in a circle and cropped to fill, so a picker showing
                        the whole card shows you something you will not get.
                        Sized by the column rather than by a number, because a
                        fixed box in a fluid grid is an oval. */}
                    <span
                      className={cn(
                        'relative block aspect-square w-full overflow-hidden rounded-full bg-surface transition-transform group-active:scale-95',
                        worn && 'ring-2 ring-[var(--brand-mint)]',
                      )}
                    >
                      <Image
                        src={item.thumb}
                        alt=""
                        fill
                        sizes="88px"
                        className="object-cover [image-rendering:pixelated]"
                      />
                    </span>
                    {worn ? (
                      <span className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full bg-brand text-primary-foreground ring-2 ring-background">
                        <Check className="size-3" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
              <Avatar seed={account.avatarSeed} size={40} />
              <p className="text-[0.78rem] text-pretty text-muted-foreground">
                Nothing in this deck yet. The mark is yours until there is.
              </p>
            </div>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
