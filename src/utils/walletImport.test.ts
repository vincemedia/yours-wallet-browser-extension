import { test, expect } from 'bun:test';
import { getKeys } from './keys';
import { previewAddresses, reviewImport, mobileIdentityPath } from './walletImport';

// Published BIP39 test vector. Never use for funds.
const words = 'abandon '.repeat(11) + 'about';
const keys = getKeys(words);
test('review matches the saved extension identity on each network', () => {
  const result = reviewImport('  ' + words.toUpperCase().replaceAll(' ', '\n '), 'yours');
  expect(result.mnemonic).toBe(words);
  for (const chain of ['test', 'main'] as const) {
    const expected = getKeys(words, null, null, null, chain);
    expect(previewAddresses(result.publicKeys, chain).map((a) => a.address)).toEqual([
      expected.walletAddress,
      expected.ordAddress,
      expected.identityAddress,
    ]);
  }
});
test('Yours JSON preserves custom paths, checks redundant fields and rejects ambiguous exports', () => {
  const data = {
    mnemonic: words,
    walletDerivationPath: keys.walletDerivationPath,
    payPk: keys.walletWif,
    ordPk: keys.ordWif,
    identityPk: keys.identityWif,
  };
  const read = (patch: object) => reviewImport(JSON.stringify({ ...data, ...patch }), 'yours');
  expect(read({})).toEqual(reviewImport(words, 'yours'));
  for (const patch of [
    { payDerivationPath: 'm' },
    { ordPk: keys.walletWif },
    { identityPk: keys.ordWif },
    { ordDerivationPath: '' },
    { identityDerivationPath: 'm/2147483648' },
  ])
    expect(() => read(patch)).toThrow();
  expect(reviewImport(JSON.stringify({ mnemonic: words, walletDerivationPath: 'm/0/0' }), 'yours').paths.payment).toBe(
    'm/0/0',
  );
});
test('other wallet, RelayX and Twetch have the reviewed paths', () => {
  expect(reviewImport(words, 'relayx').paths.ordinal).toBe("m/44'/236'/0'/2/0");
  expect(reviewImport(words, 'twetch').paths.payment).toBe('m/0/0');
  expect(reviewImport(words, 'other', { ordinal: 'm' }).paths.ordinal).toBe('m');
  expect(() => reviewImport(words, 'other', { identity: 'm/3x' })).toThrow();
});

test('mobile identity uses the original slot without changing the extension default', () => {
  const primary = reviewImport(words, 'mobile');
  expect(primary.publicKeys.identity).toBe(getKeys(words, null, null, "m/0'/0'").identityPubKey);
  expect(primary.publicKeys.identity).not.toBe(reviewImport(words, 'yours').publicKeys.identity);
  const shared = reviewImport(words, 'mobile', { identity: mobileIdentityPath('3') });
  expect(shared.publicKeys.identity).toBe(getKeys(words, null, null, "m/0'/3'").identityPubKey);
  for (const slot of ['', '01', '-1', '1.5', '2147483648']) expect(() => mobileIdentityPath(slot)).toThrow();
});
