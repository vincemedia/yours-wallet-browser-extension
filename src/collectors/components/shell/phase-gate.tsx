'use client';

import Link from '@/link';
import { usePathname } from '@/navigation';
import { FlaskConical } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { featureForPath, PHASE_FEATURES, PHASE_LABELS } from '@/lib/phase';
import { isVisibleInPhase } from '@/lib/phase';
import { usePhaseStore } from '@/lib/stores/phase-store';

/**
 * Keeps a route out of a release that does not have it.
 *
 * Hiding the tab is most of the work, but a route is reachable from a link, a
 * deep link and the back button, so the gate has to be on the page rather than
 * only on the way in. What it shows is deliberately not an error: it names the
 * release the thing belongs to and offers the switch, because the person
 * looking at this is the person who set the release.
 */
export function PhaseGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const phase = usePhaseStore((s) => s.phase);

  const key = featureForPath(pathname);
  if (!key || isVisibleInPhase(key, phase)) return <>{children}</>;

  const feature = PHASE_FEATURES.find((f) => f.key === key);
  if (!feature) return <>{children}</>;

  return (
    <div className="flex min-h-dvh flex-col justify-center px-4 py-10">
      <EmptyState
        title={`${feature.label} is ${PHASE_LABELS[feature.phase]}`}
        body={feature.because}
        action={{ label: 'Open the demo bench', href: '/settings/dev' }}
      >
        <p className="flex items-center gap-1.5 text-[0.74rem] text-muted-foreground">
          <FlaskConical className="size-3.5" />
          Showing the{' '}
          <Link href="/settings/dev" className="font-semibold underline underline-offset-2">
            {PHASE_LABELS[phase]}
          </Link>{' '}
          release
        </p>
      </EmptyState>
    </div>
  );
}
