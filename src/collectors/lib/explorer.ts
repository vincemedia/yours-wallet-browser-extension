/**
 * Where "see it on chain" goes.
 *
 * One function rather than three template literals, because an explorer is a
 * third party and third parties get replaced — and a link that is correct in
 * two places out of three is worse than one that is wrong everywhere, because
 * nobody finds it.
 *
 * Takes an outpoint or a bare txid: everything in this app is identified by
 * `txid_vout`, and the explorer only wants the transaction.
 */
const EXPLORER = 'https://bananablocks.com';

export function explorerTx(outpointOrTxid: string): string {
  return `${EXPLORER}/tx/${outpointOrTxid.split('_')[0]}`;
}

/** The block a transaction landed in. Same explorer, same reasoning. */
export function explorerBlock(height: number): string {
  return `${EXPLORER}/block/${height}`;
}
