import { PrivateKey, PublicKey } from '@bsv/sdk';
import { validateMnemonic } from 'bip39';
import { getKeys } from './keys';
import {
  DEFAULT_IDENTITY_PATH,
  DEFAULT_ORD_PATH,
  DEFAULT_RELAYX_ORD_PATH,
  DEFAULT_TWETCH_WALLET_PATH,
  DEFAULT_WALLET_PATH,
} from './constants';
import type { SupportedWalletImports } from '../services/types/keys.types';

type Paths = { payment: string; ordinal: string; identity: string };
// A mobile root and each independent recovery phrase use slot zero.
// Shared decks keep their original, zero-based slot even after reordering.
export function mobileIdentityPath(index: string) {
  if (!/^(0|[1-9]\d{0,9})$/.test(index) || Number(index) >= 2 ** 31) throw Error('Invalid mobile deck index');
  return "m/0'/" + index + "'";
}

export function importPaths(kind?: SupportedWalletImports, overrides: Partial<Paths> = {}): Paths {
  const paths = {
    payment: kind === 'twetch' ? DEFAULT_TWETCH_WALLET_PATH : overrides.payment || DEFAULT_WALLET_PATH,
    ordinal: kind === 'relayx' ? DEFAULT_RELAYX_ORD_PATH : overrides.ordinal || DEFAULT_ORD_PATH,
    identity: overrides.identity || (kind === 'mobile' ? mobileIdentityPath('0') : DEFAULT_IDENTITY_PATH),
  };
  if (kind === 'mobile' && !/^m\/0'\/\d+'$/.test(paths.identity)) throw Error('Invalid mobile identity');
  for (const path of Object.values(paths)) {
    if (
      typeof path !== 'string' ||
      !/^m(\/(0|[1-9]\d{0,9})'?){0,32}$/.test(path) ||
      path
        .split('/')
        .slice(1)
        .some((part) => parseInt(part, 10) >= 2 ** 31)
    )
      throw Error('Invalid derivation path');
  }
  return paths;
}

// Return only the normalized phrase, paths and public review data. Discard
// redundant private fields after checking that the export is internally consistent.
export function reviewImport(text: string, kind?: SupportedWalletImports, overrides?: Partial<Paths>) {
  const raw = text.trim();
  if (raw.length > 32768) throw Error('Invalid backup');
  const json = raw.startsWith('{') ? JSON.parse(raw) : undefined;
  if (json && kind !== 'yours') throw Error('Choose Yours for a JSON backup');
  const words = json ? json.mnemonic : raw;
  if (typeof words !== 'string') throw Error('Missing words');
  const mnemonic = words.toLowerCase().trim().split(/\s+/).join(' ');
  if (!validateMnemonic(mnemonic)) throw Error('Invalid phrase');
  if (json) {
    for (const field of ['payDerivationPath', 'walletDerivationPath', 'ordDerivationPath', 'identityDerivationPath']) {
      if (field in json && (typeof json[field] !== 'string' || !json[field])) throw Error('Invalid path');
    }
    if (json.payDerivationPath && json.walletDerivationPath && json.payDerivationPath !== json.walletDerivationPath)
      throw Error('Conflicting paths');
  }
  const paths = importPaths(
    kind,
    json
      ? {
          payment: json.payDerivationPath ?? json.walletDerivationPath,
          ordinal: json.ordDerivationPath,
          identity: json.identityDerivationPath,
        }
      : overrides,
  );
  const keys = getKeys(mnemonic, paths.payment, paths.ordinal, paths.identity);
  const publicKeys = { payment: keys.walletPubKey, ordinal: keys.ordPubKey, identity: keys.identityPubKey };
  if (json) {
    const fields = { payPk: 'payment', ordPk: 'ordinal', identityPk: 'identity' } as const;
    for (const field of Object.keys(fields) as (keyof typeof fields)[]) {
      if (
        field in json &&
        (typeof json[field] !== 'string' ||
          PrivateKey.fromWif(json[field]).toPublicKey().toString() !== publicKeys[fields[field]])
      )
        throw Error('Mismatched export');
    }
  }
  return { mnemonic, paths, publicKeys };
}

export function previewAddresses(keys: Paths, chain: 'main' | 'test') {
  return [
    ['Payment', keys.payment],
    ['Ordinal', keys.ordinal],
    ['Signing identity', keys.identity],
  ].map(([label, key]) => ({ label, address: PublicKey.fromString(key).toAddress(chain) }));
}
