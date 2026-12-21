import { describe, expect, it } from '@jest/globals';
import { validatePin } from '../pinRules';

describe('validatePin', () => {
  it.each([
    ['12345', 'PIN harus 6 digit.'],
    ['111111', 'PIN tidak boleh angka yang sama semua.'],
    ['123456', 'PIN tidak boleh berurutan.'],
    ['987654', 'PIN tidak boleh berurutan.'],
    ['135790', ''],
  ])('%s', (pin, message) => {
    expect(validatePin(pin)).toBe(message);
  });
});
