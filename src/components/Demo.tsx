import { ArrowRight, Expand, FlaskConical } from 'lucide-react';

export const expanded = new URLSearchParams(location.search).has('expanded');

export function ExpandWallet() {
  if (expanded) return null;
  return (
    <button
      type="button"
      className="grid size-9 place-items-center rounded-full hover:bg-white/10"
      aria-label="Open wallet in a tab"
      onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('index.html?expanded') })}
    >
      <Expand size={16} />
    </button>
  );
}

// The sandbox has no wallet API or storage. Leaving unmounts the entire demo,
// including its router, sample holdings, timers, dialogs and pending actions.
export function Demo({
  onExit,
  exitLabel = 'Set up wallet',
  route = '',
}: {
  onExit: () => void;
  exitLabel?: string;
  route?: string;
}) {
  return (
    <div className="flex h-full w-full flex-col bg-black text-white">
      <div className="flex shrink-0 items-center gap-2 bg-[#14251c] px-3 py-1 text-[13px] text-[#a1ff8b]">
        <FlaskConical size={16} />
        <strong>Demo</strong>
        <span className="mr-auto text-xs text-[#b9c9c1]">Sample data</span>
        <button
          type="button"
          onClick={onExit}
          className="flex items-center gap-1 rounded-full bg-[#a1ff8b] px-3 py-1.5 font-semibold text-black"
        >
          {exitLabel}
          <ArrowRight size={14} />
        </button>
        <ExpandWallet />
      </div>
      <iframe title="Yours demo" className="min-h-0 w-full flex-1 border-0" src={'demo.html' + route} />
    </div>
  );
}
