import { Arrivals } from '@/components/shell/arrivals';
import { Finder } from '@/components/shell/finder';
import { PhaseGate } from '@/components/shell/phase-gate';
import { TabBar } from '@/components/shell/tab-bar';

/**
 * The phone column.
 *
 * Pillar-boxed and centred on anything wider, because this is a phone app and
 * stretching it to a desktop width would be designing a different product. The
 * tab bar floats over the column rather than inside the flow, so content can
 * run underneath it.
 *
 * On a wide screen the column gets an edge and the page behind it gets a wash
 * of brand green. Without either, a near-black app on a near-black page reads
 * as a void with some text floating in it — which is what the prototype looked
 * like on a laptop, and a laptop is where most people will first open it.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 hidden lg:block"
        style={{
          background:
            'radial-gradient(70% 55% at 50% -5%, rgba(52,211,153,0.16) 0%, rgba(1,1,1,0) 60%), radial-gradient(45% 40% at 85% 100%, rgba(161,255,139,0.08) 0%, rgba(1,1,1,0) 70%)',
        }}
      />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background lg:rounded-[2.4rem] lg:shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] lg:ring-1 lg:ring-white/8">
        {/* Draws nothing. Inside the shell so the intro and anybody's public
            showcase are left alone. */}
        <Arrivals />
        {/* Mounted once. Every header's magnifier opens this one. */}
        <Finder />
        <PhaseGate>{children}</PhaseGate>
        <TabBar />
      </div>
    </>
  );
}
