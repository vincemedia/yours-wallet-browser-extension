import { openDB } from 'idb';
import { artwork, type Snapshot } from './collectibles';
import { decryptBytes, derivePreviewKey, encryptBytes } from './usbCrypto';

type PreviewCard = { id: string; name: string; collection: string; thumb?: string };
type Preview = { cards: PreviewCard[]; count: number; updated: number };
type RecordValue = { updated: number; ciphertext: Uint8Array };

const store = 'previews';
async function withDB<T>(run: (db: Awaited<ReturnType<typeof openDB>>) => Promise<T>) {
  const db = await openDB('yours-deck-previews', 1, {
    upgrade(db) {
      db.createObjectStore(store);
    },
  });
  try {
    return await run(db);
  } finally {
    db.close();
  }
}

export const removePreview = (key: string) => withDB((db) => db.delete(store, key));

async function unlockedKey() {
  const [{ passKey }, { isLocked }] = await Promise.all([
    chrome.storage.session.get('passKey'),
    chrome.storage.local.get('isLocked'),
  ]);
  if (isLocked !== false || !passKey) return;
  return derivePreviewKey(passKey);
}

async function read(key: string, secret: CryptoKey): Promise<Preview | undefined> {
  const value: RecordValue | undefined = await withDB((db) => db.get(store, key));
  if (!value) return;
  // A password or USB rekey invalidates the cache. Collection will rebuild it.
  const bytes = await decryptBytes(secret, value.ciphertext, key);
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function loadPreview(key: string): Promise<Snapshot | undefined> {
  const secret = await unlockedKey();
  if (!secret) return;
  const data = await read(key, secret);
  if (!data) return;
  return {
    ...data,
    cards: data.cards.map(({ id, name, collection, thumb }) =>
      artwork(id, name, thumb ?? '/brand/icon-512.png', collection),
    ),
  };
}

async function thumbnail(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  });
  if (
    !response.ok ||
    !response.body ||
    !/^image\/(png|jpeg|webp|gif|avif)(;|$)/i.test(response.headers.get('content-type') ?? '')
  )
    return;
  const chunks: BlobPart[] = [];
  let size = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4 * 1024 * 1024) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
  const image = await createImageBitmap(new Blob(chunks));
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 160 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.76);
  } finally {
    image.close();
  }
}

// Only the active Collection requests artwork. Switching preview decks never
// fetches an image or asks the wallet for another account's outputs.
export async function savePreview(key: string, snapshot: Snapshot, signal: AbortSignal) {
  const secret = await unlockedKey();
  if (!secret || signal.aborted) return;
  const old = await read(key, secret).catch(() => undefined);
  const known = new Map(old?.cards.map((c) => [c.id, c.thumb]));
  const sources = snapshot.cards;
  const cards = sources.map(({ id, name, collection }) => ({
    id,
    name,
    collection: collection.slice(0, 120),
    thumb: known.get(id),
  }));
  const { count, updated } = snapshot;
  const persist = async () => {
    if (signal.aborted) return;
    const bytes = new TextEncoder().encode(JSON.stringify({ cards, count, updated }));
    const ciphertext = await encryptBytes(secret, bytes, key);
    if (signal.aborted) return;
    await withDB(async (db) => {
      const tx = db.transaction(store, 'readwrite');
      const current: RecordValue | undefined = await tx.store.get(key);
      if (!signal.aborted && (!current || current.updated <= updated)) await tx.store.put({ updated, ciphertext }, key);
      await tx.done;
    });
  };
  await persist();
  // Bound offline space by encoded thumbnail bytes, not album size. Small
  // images can fill a large album while names remain searchable offline.
  const budget = 12 * 1024 * 1024;
  let used = cards.reduce((n, card) => n + (card.thumb?.length ?? 0), 0);
  const missing = cards.flatMap((card, i) => (card.thumb ? [] : [i]));
  for (let i = 0; i < missing.length && !signal.aborted; i += 4) {
    await Promise.all(
      missing.slice(i, i + 4).map(async (index) => {
        const thumb = await thumbnail(sources[index].image, signal).catch(() => undefined);
        if (thumb && used + thumb.length <= budget) {
          used += thumb.length;
          cards[index].thumb = thumb;
        }
      }),
    );
    const full = budget - used < 65536;
    if (full || i === 0 || i % 64 === 60 || i + 4 >= missing.length) await persist();
    if (full) break;
  }
}
