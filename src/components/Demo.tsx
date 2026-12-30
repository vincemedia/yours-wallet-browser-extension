import { ArrowRight, FlaskConical } from 'lucide-react';
import { WalletView } from './WalletView';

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
      <div className="flex shrink-0 items-center gap-2 bg-[#14281f] px-3 py-1 text-[13px] text-[#a1ff8b]">
        <FlaskConical size={16} />
        <strong>Demo</strong>
        <span className="mr-auto text-xs max-[315px]:hidden text-[#b9c9c1]">Sample funds</span>
        <button
          type="button"
          onClick={onExit}
          className="ml-auto flex items-center gap-1 rounded-full bg-[#a1ff8b] px-3 py-1.5 font-semibold text-black"
        >
          {exitLabel}
          <ArrowRight size={14} />
        </button>
        <WalletView />
      </div>
      <iframe title="Yours demo" className="min-h-0 w-full flex-1 border-0" src={'demo.html' + route} />
    </div>
  );
}
