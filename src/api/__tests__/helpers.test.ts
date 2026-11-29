import { bool, dateOnly, dateTime, id, money, nullableMoney, units } from '../helpers';

describe('Zod API helpers', () => {
  it('bool coerces 0/1 (int or string), null and booleans', () => {
    expect(bool.parse(true)).toBe(true);
    expect(bool.parse(false)).toBe(false);
    expect(bool.parse(1)).toBe(true);
    expect(bool.parse(0)).toBe(false);
    expect(bool.parse('1')).toBe(true);
    expect(bool.parse('0')).toBe(false);
    expect(bool.parse(null)).toBe(false);
  });

  it('money coerces numeric strings to numbers and rejects non-numeric', () => {
    expect(money.parse(1250)).toBe(1250);
    expect(money.parse('1250.50')).toBe(1250.5);
    expect(() => money.parse('abc')).toThrow();
  });

  it('nullableMoney coerces null to 0 and still rejects non-numeric', () => {
    expect(nullableMoney.parse(null)).toBe(0);
    expect(nullableMoney.parse('1250.50')).toBe(1250.5);
    expect(nullableMoney.parse(1250)).toBe(1250);
    expect(() => nullableMoney.parse('abc')).toThrow();
  });

  it('units accepts -1 (unlimited makeup) and non-negative integers', () => {
    expect(units.parse(-1)).toBe(-1);
    expect(units.parse(0)).toBe(0);
    expect(units.parse('2')).toBe(2);
    expect(() => units.parse(-2)).toThrow();
    expect(() => units.parse(1.5)).toThrow();
  });

  it('id accepts number or string and rejects other types', () => {
    expect(id.parse(1)).toBe(1);
    expect(id.parse('550e8400-e29b-41d4-a716-446655440000')).toBe(
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(() => id.parse(true)).toThrow();
  });

  it('dateTime accepts UTC Z, offset, and Laravel microsecond timestamps', () => {
    expect(dateTime.parse('2024-01-07T12:00:00.000Z')).toBe(
      '2024-01-07T12:00:00.000Z',
    );
    expect(dateTime.parse('2024-01-07T12:00:00.000+01:00')).toBe(
      '2024-01-07T12:00:00.000+01:00',
    );
    expect(dateTime.parse('2026-11-21T11:30:19.000000Z')).toBe(
      '2026-11-21T11:30:19.000000Z',
    );
    expect(() => dateTime.parse('not-a-date')).toThrow();
  });

  it('dateOnly normalizes the unset sentinel and null to null', () => {
    expect(dateOnly.parse('1990-05-20')).toBe('1990-05-20');
    expect(dateOnly.parse('1970-01-01')).toBeNull();
    expect(dateOnly.parse(null)).toBeNull();
    expect(() => dateOnly.parse('not-a-date')).toThrow();
  });
});
