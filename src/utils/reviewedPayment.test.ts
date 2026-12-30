import { expect, test } from 'bun:test';
import { LockingScript, Transaction, UnlockingScript, type WalletInterface } from '@bsv/sdk';
import { paymentCost, reviewedWallet } from './reviewedPayment';

const args = {
  description: 'Test transfer',
  outputs: [{ satoshis: 70, lockingScript: '51', outputDescription: 'payment' }],
};
function draft() {
  const parent = new Transaction();
  parent.addInput({ sourceTXID: '00'.repeat(32), sourceOutputIndex: 0, unlockingScript: new UnlockingScript() });
  parent.addOutput({ satoshis: 100, lockingScript: LockingScript.fromHex('51') });
  const tx = new Transaction();
  tx.addInput({ sourceTransaction: parent, sourceOutputIndex: 0, unlockingScript: new UnlockingScript() });
  for (const [satoshis, hex] of [
    [70, '51'],
    [20, '52'],
  ] as const)
    tx.addOutput({ satoshis, lockingScript: LockingScript.fromHex(hex) });
  return tx;
}
test('fee and service charge are separate from change and MAX is resolved', () => {
  expect(paymentCost(draft(), args, 70, false, 82)).toEqual({ amount: 70, fee: 10, service: 2, total: 82 });
  expect(
    paymentCost(draft(), { ...args, outputs: [{ ...args.outputs[0], satoshis: 2099999999999999 }] }, 80, true, 80)
      .amount,
  ).toBe(70);
  expect(() => paymentCost(draft(), args, 70, false)).toThrow();
  expect(() => paymentCost(draft(), args, 70, false, 79)).toThrow();
  expect(() =>
    paymentCost(draft(), { ...args, outputs: [{ ...args.outputs[0], lockingScript: '52' }] }, 70, false, 80),
  ).toThrow();
});
for (const state of ['cancel', 'changed', 'send'])
  test('payment review ' + state, async () => {
    const calls: string[] = [];
    const wallet = {
      createAction: async (a: { options: { signAndProcess: boolean } }) => {
        expect(a.options.signAndProcess).toBe(false);
        return { exactSpend: 80, signableTransaction: { reference: 'test', tx: draft().toAtomicBEEF() } };
      },
      signAction: async ({ reference }: { reference: string }) => {
        calls.push('sign ' + reference);
        return { txid: 'ok' };
      },
      abortAction: async ({ reference }: { reference: string }) => {
        calls.push('abort ' + reference);
      },
    } as unknown as WalletInterface;
    let changed = false;
    const action = reviewedWallet(
      wallet,
      70,
      false,
      async () => {
        if (changed) throw Error('Deck changed');
      },
      async (cost) => {
        expect(cost.total).toBe(80);
        changed = state === 'changed';
        return state !== 'cancel';
      },
    ).createAction(args);
    if (state === 'send') await action;
    else await expect(action).rejects.toThrow();
    expect(calls).toEqual([state === 'send' ? 'sign test' : 'abort test']);
  });
