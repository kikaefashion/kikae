import type { CurrentUser } from '@/api/endpoints/current-user';

import { changedProfileFields, displayPhone } from '../selectors';

const current = {
  id: 1,
  fname: 'Ada',
  lname: 'Okafor',
  email: 'ada@example.com',
  phone: '234,8000000000',
  profilePic: null,
  dob: '1990-05-20',
  usertype_id: 1,
  usertype: { id: 1, name: 'Customer', store_id: null },
  addresses: [],
  followings: [],
  user_badge: [],
} as CurrentUser;

describe('displayPhone', () => {
  it('extracts the local digits from the legacy stored format', () => {
    expect(displayPhone('234,8000000000')).toBe('8000000000');
    expect(displayPhone('2348000000000')).toBe('8000000000');
    expect(displayPhone('')).toBe('');
    expect(displayPhone(null)).toBe('');
  });
});

describe('changedProfileFields', () => {
  it('returns nothing when nothing changed', () => {
    expect(
      changedProfileFields(current, {
        fname: 'Ada',
        lname: 'Okafor',
        phone: '8000000000',
        dob: '1990-05-20',
      }),
    ).toEqual({});
  });

  it('returns only the changed fields', () => {
    const out = changedProfileFields(current, {
      fname: 'Adaeze',
      lname: 'Okafor',
      phone: '8000000000',
      dob: '1990-05-20',
    });
    expect(out).toEqual({ fname: 'Adaeze' });
  });

  it('normalizes the phone to the legacy 234,XXXXXXXXXX format', () => {
    const out = changedProfileFields(current, {
      fname: 'Ada',
      lname: 'Okafor',
      phone: '08000000001',
      dob: '1990-05-20',
    });
    expect(out.phone).toBe('234,8000000001');
  });

  it('maps an empty dob to null (never the 1970-01-01 sentinel)', () => {
    const out = changedProfileFields(current, {
      fname: 'Ada',
      lname: 'Okafor',
      phone: '8000000000',
      dob: '',
    });
    expect(out.dob).toBeNull();
  });
});
