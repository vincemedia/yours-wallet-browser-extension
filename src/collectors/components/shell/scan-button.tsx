'use client';

import Link from '@/link';
import { ScanQrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * The scanner, from anywhere.
 *
 * First in the action cluster on every top-level screen, and in the same place
 * on all five, because the thing it answers to is not in the app at all: a
 * code is already in front of you, on a website or a hoarding or a door, and
 * whichever tab you happened to leave the wallet on is the one you will open.
 * A capability you can only reach from one tab is one nobody reaches in time.
 *
 * One button rather than two. Sign in, claim and redeem are three different
 * codes but one camera, and two scan buttons side by side in a header is a
 * choice nobody can make from the icons.
 */
export function ScanButton() {
  return (
    <Button variant="secondary" size="icon-xl" aria-label="Scan a code" asChild>
      <Link href="/scan">
        <ScanQrCode className="size-[1.1rem]" />
      </Link>
    </Button>
  );
}
