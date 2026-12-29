import { useApp } from '@/lib/stores/app-store';
import { getCollectible } from '@/lib/data/collections';
import type { LiveAccount } from '@/lib/use-account';
import { useHidden } from '@/lib/use-hidden';
import { DeckViewer } from './deck-viewer';

export function DeckBox({ account }: { account: LiveAccount }) {
  const hidden = useHidden();
  const finish = useApp((state) => state.finishes[account.id] ?? 'Gloss');
  const setFinish = useApp((state) => state.setFinish);
  const visible = [...account.ownedIds].flatMap((id) => {
    const item = getCollectible(id);
    return item && !hidden.has(item.collection) ? [item] : [];
  });
  return (
    <DeckViewer
      account={account}
      visible={visible}
      finish={finish}
      onFinish={(value) => setFinish(account.id, value)}
    />
  );
}
