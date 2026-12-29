'use client';

import { useState } from 'react';
import Link from '@/link';
import { toast } from 'sonner';
import {
  Archive,
  AtSign,
  ChevronRight,
  DollarSign,
  Eye,
  EyeOff,
  FileDown,
  FlaskConical,
  HeartHandshake,
  KeyRound,
  LayoutGrid,
  Moon,
  RotateCcw,
  ScanQrCode,
  Sparkles,
  Sun,
  UserRound,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { useTheme } from '@/theme';
import { ExportSheet } from '@/components/settings/export-sheet';
import { ForgetSheet } from '@/components/accounts/forget-sheet';
import { Screen } from '@/components/shell/screen';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/stores/app-store';
import { useMounted } from '@/lib/use-mounted';
import { useAccount, useLiveAccounts } from '@/lib/use-account';
import { cn } from '@/lib/utils';

/**
 * Settings.
 *
 * Grouped by what a row is *about* rather than by what kind of control it is,
 * and ordered the way somebody arrives: who you are, then what you see, then
 * what it does, then the two things that take something away — the deck you
 * are standing on, and the prototype itself. The destructive pair is last and
 * in that order, because forgetting a deck is a decision and resetting the demo
 * is a tool.
 *
 * Short, deliberately. A prototype with forty switches is a prototype nobody
 * reads, and every row here changes something you can go and look at.
 */
export default function SettingsPage() {
  const account = useAccount();
  const decks = useLiveAccounts();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();

  const setSeenIntro = useApp((s) => s.setSeenIntro);
  const seenCoach = useApp((s) => s.seenCoach);
  const hidden = useApp((s) => s.hidden);
  const showMissing = useApp((s) => s.showMissing);
  const fiatFirst = useApp((s) => s.fiatFirst);
  const setFiatFirst = useApp((s) => s.setFiatFirst);
  const setShowMissing = useApp((s) => s.setShowMissing);
  const haptics = useApp((s) => s.haptics);
  const setHaptics = useApp((s) => s.setHaptics);
  const sound = useApp((s) => s.sound);
  const setSound = useApp((s) => s.setSound);
  const roundUp = useApp((s) => s.roundUp);
  const handlePlan = useApp((s) => s.handlePlans)[account.id];
  const setRoundUp = useApp((s) => s.setRoundUp);

  const [forgetting, setForgetting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const dark = !mounted || resolvedTheme !== 'light';
  /** The last one standing has nowhere to send you. */
  const canForget = decks.length > 1;

  return (
    <Screen back="/decks" title="Settings" eyebrow={account.name}>
      <div className="flex flex-col gap-5 px-4 pt-2">
        <Group title="You">
          <LinkRow href="/settings/profile" icon={UserRound} label="Profile and avatar" />
          <LinkRow
            href="/settings/handle"
            icon={AtSign}
            label="Your handle"
            hint={handlePlan ? `${account.handle} · rented` : account.handle}
          />
          <LinkRow
            href={`/u/${account.handle.split('@')[0]}`}
            icon={Eye}
            label="Public showcase"
            hint="What a stranger sees"
          />
          <LinkRow href="/settings/backups" icon={KeyRound} label="Keys and backup" />
        </Group>

        <Group title="What you see">
          <ToggleRow
            icon={dark ? Moon : Sun}
            label="Dark"
            hint="Artwork and colour tinting read strongest on near-black"
            checked={dark}
            onChange={(next) => setTheme(next ? 'dark' : 'light')}
          />
          <ToggleRow
            icon={DollarSign}
            label="Prices in dollars"
            hint="Leads with USD instead of BSV. Fees and balances stay in BSV"
            checked={fiatFirst}
            onChange={setFiatFirst}
          />

          <ToggleRow
            icon={LayoutGrid}
            label="Show what I'm missing"
            hint="Gaps in a set, dimmed alongside what you hold"
            checked={showMissing}
            onChange={(next) => {
              setShowMissing(next);
              toast.success(next ? 'Sets show their gaps again' : 'Sets show only what you hold');
            }}
          />
          <LinkRow
            href="/settings/hidden"
            icon={EyeOff}
            label="Hidden collections"
            hint={hidden.length === 0 ? 'Nothing put away' : `${hidden.length} kept out of Explore and search`}
          />
        </Group>

        <Group title="How it feels">
          <ToggleRow
            icon={Vibrate}
            label="Haptics"
            hint="Feel card flips and pack tears on supported devices"
            checked={haptics}
            onChange={setHaptics}
          />
          <ToggleRow
            icon={Volume2}
            label="Sound"
            hint="The lighter, and the fire. Nothing else makes a noise"
            checked={sound}
            onChange={setSound}
          />
        </Group>

        <Group title="Paying it back">
          <ToggleRow
            icon={HeartHandshake}
            label="Keep it running"
            hint="A cent a transaction, itemised. Your collection needs somewhere to outlast you"
            checked={roundUp}
            onChange={(next) => {
              setRoundUp(next);
              toast.success(next ? 'Thank you. A cent a transaction' : 'Nothing extra on your transactions');
            }}
          />
        </Group>

        <Group title="Your records">
          <button
            type="button"
            onClick={() => setExporting(true)}
            className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
          >
            <Badge icon={FileDown} />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.92rem] font-semibold">Export for the books</span>
              <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                A year of movements with cost basis, one deck or all of them
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </Group>

        <Group title="Websites">
          <LinkRow
            href="/settings/sign-ins"
            icon={ScanQrCode}
            label="Sign-ins"
            hint="Sites you signed in to with this deck, and the way out of them"
          />
        </Group>

        <Group title="This deck">
          <button
            type="button"
            disabled={!canForget}
            onClick={() => setForgetting(true)}
            className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary disabled:opacity-50"
          >
            <Badge icon={Archive} tone="destructive" />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.92rem] font-semibold text-destructive">Forget {account.name}</span>
              <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                {canForget
                  ? 'Takes it off your decks. The keys and everything in it stay on the chain'
                  : 'Your last deck. Add another before putting this one away'}
              </span>
            </span>
          </button>
        </Group>

        <Group title="Help and hints">
          <button
            type="button"
            onClick={() => {
              setSeenIntro(false);
              toast.success('Intro reset', { description: 'Open it from Decks.' });
            }}
            className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-secondary"
          >
            <Badge icon={Sparkles} />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.92rem] font-semibold">Replay the intro</span>
              <span className="block text-[0.72rem] text-pretty text-muted-foreground">
                Five steps on what a collection is for
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
          <div className="flex items-center gap-3 p-3.5">
            <Badge icon={RotateCcw} />
            <span className="min-w-0 flex-1">
              <span className="block text-[0.92rem] font-semibold">Coach marks</span>
              <span className="block text-[0.72rem] text-muted-foreground tabular-nums">
                {seenCoach.length} dismissed
              </span>
            </span>
            <Button
              variant="secondary"
              size="sm"
              className="h-9 rounded-full px-3.5"
              onClick={() => {
                useApp.setState({ seenCoach: [] });
                toast.success('Coach marks will show again');
              }}
            >
              Show again
            </Button>
          </div>
        </Group>

        {/* Last, and named for what it is. Everything above this line is the
            product; this is the switchboard behind it. */}
        <Group title="Prototype">
          <LinkRow
            href="/settings/dev"
            icon={FlaskConical}
            label="Demo bench"
            hint="Pick a release, empty the wallet, replay the first run"
          />
        </Group>
      </div>

      <ExportSheet open={exporting} onOpenChange={setExporting} />
      <ForgetSheet account={account} open={forgetting} onOpenChange={setForgetting} />
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-0.5 text-[0.95rem] font-bold">{title}</h2>
      <div className="divide-y divide-border overflow-hidden rounded-[1.4rem] bg-surface">{children}</div>
    </section>
  );
}

function Badge({ icon: Icon, tone }: { icon: typeof Sun; tone?: 'destructive' }) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-background',
        tone === 'destructive' && 'text-destructive',
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

function LinkRow({ href, icon, label, hint }: { href: string; icon: typeof Sun; label: string; hint?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 p-3.5 transition-colors hover:bg-secondary">
      <Badge icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] font-semibold">{label}</span>
        {hint ? <span className="block text-[0.72rem] text-pretty text-muted-foreground">{hint}</span> : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

function ToggleRow({
  icon,
  label,
  hint,
  checked,
  onChange,
}: {
  icon: typeof Sun;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 p-3.5">
      <Badge icon={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] font-semibold">{label}</span>
        {hint ? <span className="block text-[0.72rem] text-pretty text-muted-foreground">{hint}</span> : null}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}
