'use client';

import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { AccountAvatar, Avatar } from '@/components/avatar';
import { Thumb } from '@/components/collectible/thumb';
import { WrapFace } from '@/components/send/gift-wrap';
import type { Account, Collectible } from '@/lib/types';

/**
 * It is on its way.
 *
 * Sonner's default success is a tick and two lines, which says the broadcast
 * worked and nothing about what left. This says who has it now: the thing and
 * the person overlap, in that order, because handing something over is one
 * gesture and not two facts.
 *
 * Wrapped, the thing on the left is the wrapper rather than the artwork:
 * quoting the picture here would be the sender's own receipt spoiling the
 * surprise they just paid a cent to keep.

 * The line under a wrapped send says what the wrapping bought rather than
 * repeating that it was wrapped. Two facts, both of them new: it stays shut
 * until they open it, and you are told when that happens.
 */
export function SentToast({
  item,
  recipient,
  to,
  wrapped = false,
  line,
}: {
  /** The collectible that left. Omitted when it was money. */
  item?: Collectible;
  /** The person, when we know their face. */
  recipient?: Account;
  /** Their handle, which we always have. */
  to: string;
  wrapped?: boolean;
  /** Overrides the second line, e.g. an amount and a ticker. */
  line?: string;
}) {
  return (
    <div className="flex w-full items-center gap-3.5 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]">
      {/* The thing leaving, and the face it is landing on. Overlapped, so the
          pair reads as one handover rather than two avatars in a row. */}
      <span className="relative grid h-12 w-[4.6rem] shrink-0 place-items-center">
        <motion.span
          className="absolute left-0 size-11"
          initial={{ opacity: 0, x: 10, scale: 0.86, rotate: -8 }}
          animate={{ opacity: 1, x: 0, scale: 1, rotate: -7 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20, mass: 0.8 }}
        >
          {item ? (
            wrapped ? (
              <WrapFace line="" />
            ) : (
              <Thumb
                src={item.thumb}
                width={item.width}
                height={item.height}
                sizes="44px"
                radius="rounded-xl"
                className="size-full bg-surface"
              />
            )
          ) : (
            <span className="grid size-full place-items-center rounded-xl bg-accent text-[0.68rem] font-bold tracking-wide text-brand-ink">
              BSV
            </span>
          )}
        </motion.span>

        <motion.span
          className="absolute right-0"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.16 }}
        >
          <span className="relative block rounded-full ring-2 ring-surface-raised">
            {recipient ? <AccountAvatar account={recipient} size={38} /> : <Avatar seed={to} size={38} />}
            <motion.span
              className="absolute -right-1 -bottom-1 grid size-[1.1rem] place-items-center rounded-full bg-brand ring-2 ring-surface-raised"
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 17, delay: 0.34 }}
            >
              <Check className="size-2.5 text-primary-foreground" strokeWidth={3.5} />
            </motion.span>
          </span>
        </motion.span>
      </span>

      <motion.span
        className="min-w-0 flex-1"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.28 }}
      >
        <span className="block text-[0.9rem] leading-tight font-bold">{wrapped ? 'Wrapped and sent' : 'Sent'}</span>
        <span className="block truncate text-[0.74rem] text-muted-foreground">
          {line ?? `${item?.shortName} to ${to}`}
        </span>
        {wrapped ? (
          <span className="mt-0.5 block text-[0.68rem] font-semibold text-brand-ink">
            Sealed until they tear it. You get the ping.
          </span>
        ) : null}
      </motion.span>
    </div>
  );
}
