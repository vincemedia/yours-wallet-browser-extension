import { describe, test, expect } from 'bun:test';
import { paymentAmounts, validDestination } from './recipients';

const bsv = { amountType: 'bsv' as const, satSendAmount: 100, usdSendAmount: null };
const usd = { amountType: 'usd' as const, satSendAmount: null, usdSendAmount: 1 };
describe('send review', () => {
  test('only an explicit single MAX at the current balance can sweep', () => {
    const max = { ...bsv, max: true };
    expect(paymentAmounts([max], 50, 100).sendAll).toBe(true);
    for (const draft of [
      [bsv],
      [{ ...max, satSendAmount: 1 }],
      [
        { ...max, satSendAmount: 50 },
        { ...bsv, satSendAmount: 50 },
      ],
      [{ ...usd, max: true }],
    ]) {
      expect(paymentAmounts(draft, 1e6, 100).sendAll).toBe(false);
    }
    expect(paymentAmounts([max], 50, 200).sendAll).toBe(false);
  });
  test('invalid amounts and unaffordable totals block review', () => {
    for (const n of [0, -1, NaN, Infinity, 1.2, 101, null])
      expect(paymentAmounts([{ ...bsv, satSendAmount: n }], 50, 100).valid).toBe(false);
    expect(paymentAmounts([bsv, bsv], 50, 150).valid).toBe(false);
  });
  test('USD needs a rate, BSV does not', () => {
    expect(paymentAmounts([usd], 0, 1e8)).toMatchObject({ valid: false, missingRate: true });
    expect(paymentAmounts([bsv], 0, 100).valid).toBe(true);
    expect(paymentAmounts([usd, bsv], 50, 1e8)).toMatchObject({ valid: true, amounts: [2000000, 100], total: 2000100 });
  });
  test('address type and network match the wallet', () => {
    const main = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
    const testnet = 'mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn';
    expect(validDestination(main, 'main')).toBe(true);
    expect(validDestination(testnet, 'test')).toBe(true);
    expect(validDestination(main, 'test')).toBe(false);
    expect(validDestination(testnet, 'main')).toBe(false);
    for (const bad of ['', 'invalid', main + 'x', '36bJ4iqZbNevh9b9kzaMEkXb28Gpqrv2bd'])
      expect(validDestination(bad, 'main')).toBe(false);
  });
});
