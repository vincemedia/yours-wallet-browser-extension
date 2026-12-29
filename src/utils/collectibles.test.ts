import { describe, expect, test } from 'bun:test';
import { getOutputName } from './format';
import { asCard, parseMarket, snapshotKey } from './collectibles';

const id = '1'.repeat(64) + '_0';
const origin = '2'.repeat(64) + '_1';
const listing = {
  outpoint: id,
  origin: { outpoint: origin, data: { insc: { file: { type: 'image/png' } }, map: { name: 'Blue' } } },
  data: { list: { price: 17 } },
};
describe('collector data boundaries', () => {
  test('separates active listings, spent outputs and completed sales', () => {
    const sale = { ...listing, data: { list: { price: 41, sale: true } } };
    const rows = [listing, listing, { ...listing, spend: 'tx' }, sale];
    expect(parseMarket(rows, false).map((i) => i.sats)).toEqual([17]);
    expect(parseMarket(rows, true).map((i) => i.sats)).toEqual([41]);
  });
  test('refuses bad outpoints and prices and never uses an arbitrary image URL', () => {
    expect(
      parseMarket(
        [{ ...listing, outpoint: '../not-an-outpoint' }, { ...listing, data: { list: { price: 0.1 } } }, null],
        false,
      ),
    ).toEqual([]);
    expect(
      parseMarket(
        [{ ...listing, origin: { outpoint: origin, data: { map: { image: 'https://invalid.example' } } } }],
        false,
      )[0].image,
    ).toBe('/brand/icon-512.png');
    expect(() => parseMarket({}, false)).toThrow();
  });
  test('uses the origin for art, preserving the spendable outpoint for selection', () => {
    const output = {
      outpoint: id,
      tags: ['type:image/jpeg', 'origin:' + origin, 'name:Card'],
      satoshis: 1,
      spendable: true,
    };
    expect(asCard(output, (ref) => '/' + ref)).toMatchObject({ id, name: 'Card', image: '/' + origin });
    expect(asCard({ ...output, tags: ['type:text/html'] }, (ref) => ref)).toBeUndefined();
  });
  test('ignores malformed collectible labels before rendering', () => {
    expect(getOutputName({ customInstructions: '{"name":{"invalid":true}}', tags: ['name:On-chain name'] })).toBe(
      'On-chain name',
    );
  });
  test('isolates snapshots across networks and identities', () => {
    expect(
      new Set([snapshotKey('testnet', 'one'), snapshotKey('mainnet', 'one'), snapshotKey('testnet', 'two')]).size,
    ).toBe(3);
  });
});
