import { parseIsoDate } from '../date';

describe('parseIsoDate', () => {
  it('parses Laravel 6-digit microsecond timestamps', () => {
    const date = parseIsoDate('2026-11-21T11:30:19.000000Z');

    expect(Number.isNaN(date.getTime())).toBe(false);
    expect(date.getUTCFullYear()).toBe(2026);
    expect(date.getUTCMonth()).toBe(10); // November
    expect(date.getUTCDate()).toBe(21);
  });

  it('truncates microseconds to milliseconds', () => {
    expect(
      parseIsoDate('2026-11-21T11:30:19.123456Z').getUTCMilliseconds(),
    ).toBe(123);
  });

  it('keeps 3-digit fractions and offsets intact', () => {
    expect(parseIsoDate('2024-01-07T12:00:00.000Z').getTime()).toBe(
      Date.parse('2024-01-07T12:00:00.000Z'),
    );
    expect(parseIsoDate('2024-01-07T12:00:00.000+01:00').getTime()).toBe(
      Date.parse('2024-01-07T12:00:00.000+01:00'),
    );
  });

  it('returns an invalid date for non-date input', () => {
    expect(Number.isNaN(parseIsoDate('not-a-date').getTime())).toBe(true);
  });
});
