import { expect, test } from 'bun:test';
import { amountError, displayAmount, roundAmount } from './demo-amount';

test('Demo amounts reject malformed pastes and fractional units without changing their meaning', () => {
  for (const invalid of ['-2', '+2', '1e5', '12.3.4', '0.000000001', '5 BSV', '1234567890123456789']) {
    expect(amountError(invalid, 8)).not.toBe('');
  }
  expect(amountError('1.5', 0)).not.toBe('');
  expect(amountError('1,50', 2)).toBe('');
  expect(amountError('.00000001', 8)).toBe('');
});

test('Conversions preserve whole digits and round to asset precision', () => {
  expect(displayAmount(100, 0)).toBe('100');
  expect(displayAmount(100.01, 8)).toBe('100.01');
  expect(displayAmount(0.00000001, 8)).toBe('0.00000001');
  expect(roundAmount(0.000000001, 8)).toBe(0);
});
