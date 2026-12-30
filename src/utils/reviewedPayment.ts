import { Transaction, type CreateActionArgs, type WalletInterface } from '@bsv/sdk';

export type PaymentCost = { amount: number; fee: number; service: number; total: number };

export function paymentCost(
  tx: Transaction,
  args: CreateActionArgs,
  expected: number,
  max: boolean,
  exact?: number,
): PaymentCost {
  const outputs = args.outputs ?? [];
  if (!outputs.length || (max && outputs.length !== 1)) throw Error('Missing recipient');
  const remaining = tx.outputs.slice();
  let amount = 0;
  for (const output of outputs) {
    const index = remaining.findIndex(
      (o) =>
        o.lockingScript.toHex() === output.lockingScript.toLowerCase() &&
        (max ? output.satoshis === 2099999999999999 : o.satoshis === output.satoshis),
    );
    if (index < 0) throw Error('Recipient changed');
    amount += remaining.splice(index, 1)[0].satoshis ?? NaN;
  }
  const fee = tx.getFee();
  // Without signer metadata, extra outputs could be change or a service fee.
  const total = exact ?? (remaining.length ? NaN : amount + fee);
  const service = total - amount - fee;
  if (
    ![amount, fee, total, service].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !amount ||
    (max ? total : amount) !== expected
  )
    throw Error('Payment total could not be verified');
  return { amount, fee, service, total };
}

// Keep the SDK's address, Paymail and handle resolution and delivery. The only
// action that can be signed is the same prepared reference shown for review.
export function reviewedWallet(
  wallet: WalletInterface,
  expected: number,
  max: boolean,
  check: () => Promise<void>,
  review: (cost: PaymentCost) => Promise<boolean>,
) {
  let started = false;
  const createAction: WalletInterface['createAction'] = async (args) => {
    if (started) throw Error('Payment already prepared');
    started = true;
    await check();
    const result = await wallet.createAction({
      ...args,
      options: { ...args.options, signAndProcess: false, returnTXIDOnly: false, randomizeOutputs: false },
    });
    const draft = result.signableTransaction;
    if (!draft) throw Error('Payment could not be prepared');
    const { reference } = draft;
    let signing = false;
    try {
      const cost = paymentCost(
        Transaction.fromAtomicBEEF(draft.tx),
        args,
        expected,
        max,
        (result as { exactSpend?: number }).exactSpend,
      );
      await check();
      if (!(await review(cost))) throw Error('Payment cancelled');
      await check();
      signing = true;
      return await wallet.signAction({
        reference,
        spends: {},
        options: {
          noSend: args.options?.noSend,
          returnTXIDOnly: false,
          acceptDelayedBroadcast: false,
        },
      });
    } finally {
      if (!signing) await wallet.abortAction({ reference });
    }
  };
  return new Proxy(wallet, {
    get(target, key) {
      if (key === 'createAction') return createAction;
      const value = Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
