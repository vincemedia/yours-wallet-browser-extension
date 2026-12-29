'use client';

import Link from '@/link';
import { toast } from 'sonner';
import { LogOut, ScanQrCode } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/shell/screen';
import { SiteMark } from '@/components/shell/site-mark';
import { Button } from '@/components/ui/button';
import { useSignIns } from '@/lib/use-sign-ins';

/**
 * Where this deck is signed in.
 *
 * The other half of scanning a sign-in code: a login you cannot see is a login
 * you cannot end. Signing out stops a site seeing your handle, and that is all
 * it ever had, so the copy says so rather than implying something was at risk.
 *
 * Undo lives in the toast rather than in a confirmation. Signing out is cheap
 * and reversible by scanning again; a dialog in front of it would be a dialog
 * in front of the safe action.
 */
export default function SignInsPage() {
  const { sites, signOut, restore } = useSignIns();

  function revoke(ids: string[], label: string) {
    signOut(ids);
    toast.success(label, {
      description: 'They cannot see your handle any more.',
      action: { label: 'Undo', onClick: () => restore(ids) },
    });
  }

  return (
    <Screen
      back="/settings"
      title="Sign-ins"
      eyebrow="Websites"
      action={
        <Button variant="secondary" size="icon-xl" aria-label="Scan to sign in" asChild>
          <Link href="/scan">
            <ScanQrCode className="size-[1.1rem]" />
          </Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-4 px-4 pt-2">
        {sites.length === 0 ? (
          <EmptyState
            title="Not signed in anywhere"
            body="Sign in to a site with this deck instead of a password. Scan the code it shows and it sees your handle, never your collection."
            action={{ label: 'Scan a sign-in code', href: '/signin' }}
          />
        ) : (
          <>
            <ul className="divide-y divide-border overflow-hidden rounded-[1.4rem] bg-surface">
              {sites.map((site) => (
                <li key={site.id} className="flex items-center gap-3 p-3.5">
                  <SiteMark site={site} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.92rem] font-semibold">{site.name}</span>
                    <span className="block truncate text-[0.72rem] text-muted-foreground">
                      {site.domain} · sees {site.sees.toLowerCase()}
                    </span>
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="shrink-0 rounded-full"
                    onClick={() => revoke([site.id], `Signed out of ${site.name}`)}
                  >
                    Sign out
                  </Button>
                </li>
              ))}
            </ul>

            <Button
              variant="ghost"
              size="xl"
              className="w-full text-destructive"
              onClick={() =>
                revoke(
                  sites.map((site) => site.id),
                  `Signed out of ${sites.length} sites`,
                )
              }
            >
              <LogOut className="size-4" />
              Sign out everywhere
            </Button>
          </>
        )}

        <p className="px-1 text-[0.76rem] leading-snug text-pretty text-muted-foreground">
          A site you signed in to knows your handle and whatever your showcase already makes public. None of them can
          see a balance, and none of them can move a collectible without you signing for it.
        </p>
      </div>
    </Screen>
  );
}
