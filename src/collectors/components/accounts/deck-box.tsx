import { useApp } from '@/lib/stores/app-store';
import { getCollectible } from '@/lib/data/collections';
import type { LiveAccount } from '@/lib/use-account';
import { useHidden } from '@/lib/use-hidden';
import { DeckViewer } from './deck-viewer';

export function DeckBox({ account, endPreview }: { account: LiveAccount; endPreview?: () => void }) {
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
      onFinish={endPreview ? undefined : (value) => setFinish(account.id, value)}
      onCollection={endPreview}
      collectionLabel={endPreview ? 'End preview' : 'Collection'}
    />
  );
}
