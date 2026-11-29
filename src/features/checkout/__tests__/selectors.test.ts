import { AddressSchema, type Address } from '@/api/endpoints/address';

import {
  formatAddressPhone,
  formatPhoneForSubmit,
  preselectDefaultAddress,
  toLegacyPhone,
} from '../selectors';

describe('phone formatting', () => {
  it('normalizes the three input formats to the legacy outbound format', () => {
    expect(formatPhoneForSubmit('+2349038692680')).toBe('234,9038692680');
    expect(formatPhoneForSubmit('2349038692680')).toBe('234,9038692680');
    expect(formatPhoneForSubmit('09038692680')).toBe('234,9038692680');
  });

  it('accepts plain digits', () => {
    expect(formatPhoneForSubmit('9038692680')).toBe('234,9038692680');
  });

  it('round-trips the backend comma format', () => {
    expect(formatPhoneForSubmit('234,8000000000')).toBe('234,8000000000');
  });

  it('returns null for invalid input', () => {
    expect(formatPhoneForSubmit('123')).toBeNull();
    expect(formatPhoneForSubmit('')).toBeNull();
  });

  it('formats the two backend phone shapes for display', () => {
    expect(formatAddressPhone('234,8000000000')).toBe('+2348000000000');
    expect(formatAddressPhone('2348000000000')).toBe('+2348000000000');
    expect(formatAddressPhone(null)).toBe('');
  });

  it('toLegacyPhone strips the plus and inserts the comma', () => {
    expect(toLegacyPhone('+2349038692680')).toBe('234,9038692680');
  });
});

describe('preselectDefaultAddress', () => {
  const base: Address = {
    id: 1,
    address: '1 Example Street',
    state_id: 25,
    city: 'Ikeja',
    isDefault: false,
  };

  it('selects the default over the first', () => {
    const addresses: Address[] = [
      { ...base, id: 1, isDefault: false },
      { ...base, id: 2, isDefault: true },
    ];
    expect(preselectDefaultAddress(addresses)?.id).toBe(2);
  });

  it('falls back to the first when none is default', () => {
    const addresses: Address[] = [
      { ...base, id: 1, isDefault: false },
      { ...base, id: 2, isDefault: false },
    ];
    expect(preselectDefaultAddress(addresses)?.id).toBe(1);
  });

  it('preselects the default when the flag arrives as a string or number', () => {
    const addresses = [
      AddressSchema.parse({ id: 1, address: 'a', isDefault: 0 }),
      AddressSchema.parse({ id: 2, address: 'b', isDefault: '1' }),
    ];
    expect(preselectDefaultAddress(addresses)?.id).toBe(2);
  });

  it('returns null for an empty list', () => {
    expect(preselectDefaultAddress([])).toBeNull();
  });
});
