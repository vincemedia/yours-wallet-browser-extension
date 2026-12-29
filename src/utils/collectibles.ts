import type { WalletOutput } from '@bsv/sdk';
import type { DeckArt } from '@/components/accounts/deck-viewer';
import { getOutputName, getTagValue, resolveOriginOutpoint } from './format';

const imageType = /^image\/(png|jpeg|webp|gif|avif)$/i;
const outpoint = /^[0-9a-f]{64}_\d{1,10}$/i;
export const marketUrl = 'https://ordinals.gorillapool.io/api/market';

export function artwork(id: string, name: string, image: string, collection: string): DeckArt {
  return {
    id,
    name,
    shortName: name,
    image,
    thumb: image,
    collection,
    width: 1,
    height: 1,
    rarityLabel: null,
    palette: { stops: ['#175542', '#262c35'] },
  };
}

export function asCard(output: WalletOutput, urlFor: (outpoint: string) => string): DeckArt | undefined {
  const origin = resolveOriginOutpoint(output) ?? output.outpoint;
  if (
    !imageType.test(getTagValue(output.tags, 'type')?.split(';')[0] ?? '') ||
    !/^[a-f0-9]{64}[._]\d{1,10}$/i.test(origin)
  )
    return;
  const name = getOutputName(output, 'Ordinal ' + origin.slice(0, 8));
  return artwork(
    output.outpoint,
    typeof name === 'string' ? name.slice(0, 120) : 'Ordinal',
    urlFor(origin),
    getTagValue(output.tags, 'collection') || 'Yours',
  );
}

export type MarketCard = DeckArt & { sats: number; origin: string };
export function parseMarket(rows: unknown, sales: boolean) {
  if (!Array.isArray(rows)) throw Error('Invalid 1Sat response');
  const results = new Map<string, MarketCard>();
  for (const row of rows) {
    const list = row?.data?.list,
      origin = row?.origin;
    if (
      !list ||
      typeof row.outpoint !== 'string' ||
      typeof origin?.outpoint !== 'string' ||
      !outpoint.test(row.outpoint) ||
      !outpoint.test(origin.outpoint) ||
      !Number.isSafeInteger(list.price) ||
      list.price < 1 ||
      (sales ? list.sale !== true : !!row.spend || !!list.sale)
    )
      continue;
    const label = origin.data?.map?.name;
    const name = (typeof label === 'string' && label.trim().slice(0, 100)) || 'Ordinal ' + origin.outpoint.slice(0, 10);
    const src = imageType.test(origin.data?.insc?.file?.type)
      ? 'https://ordinals.gorillapool.io/content/' + origin.outpoint
      : '/brand/icon-512.png';
    results.set(row.outpoint, {
      ...artwork(row.outpoint, name, src, '1Sat'),
      sats: list.price,
      origin: origin.outpoint,
    });
  }
  return [...results.values()];
}

export const snapshotKey = (network: string, identity: string) => 'deck-view:' + network + ':' + identity;
export type Snapshot = { cards: DeckArt[]; count: number; updated: number };
