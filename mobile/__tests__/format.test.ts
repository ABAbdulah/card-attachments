import {
  formatDay,
  formatMoney,
  monthName,
  readable,
} from '../src/lib/format';

const now = new Date(2026, 11, 24);

describe('formatMoney', () => {
  it('drops the decimals of large and whole amounts only', () => {
    expect(formatMoney(6003.42, 'PKR')).toBe('Rs\u00a06,003');
    expect(formatMoney(1234567, 'PKR')).toBe('Rs\u00a01,234,567');
    expect(formatMoney(999.999, 'USD')).toBe('$1,000.00');
    expect(formatMoney(19.99, 'USD')).toBe('$19.99');
    expect(formatMoney(15, 'USD')).toBe('$15');
    expect(formatMoney(15, 'USD', { exact: true })).toBe('$15.00');
    expect(formatMoney(1234.5, 'USD', { exact: true })).toBe('$1,234.50');
  });

  it('writes the code of a currency that has no symbol here', () => {
    expect(formatMoney(-49.5, 'AED')).toBe('-AED\u00a049.50');
  });
});

describe('readable', () => {
  it('rewrites dates and amounts in a sentence from the server', () => {
    expect(readable('It charged PKR 1400 on 2026-12-09.', now)).toBe(
      'It charged Rs\u00a01,400 on 9 Dec.',
    );
    expect(readable('Went from USD 15.49 to USD 17.99', now)).toBe(
      'Went from $15.49 to $17.99',
    );
  });

  it('leaves other text alone', () => {
    const text = 'Scan 3 statements, PDF 12 pages, AED 49.50';
    expect(readable(text, now)).toBe(text);
  });
});

describe('dates', () => {
  it('leaves out the year when the month cannot mean another one', () => {
    expect(monthName('2027-01', now)).toBe('January');
    expect(monthName('2026-01', now)).toBe('January');
    expect(formatDay('2027-01-08', now)).toBe('8 Jan');
  });

  it('keeps the year when the month could mean another one', () => {
    expect(monthName('2027-06', now)).toBe('June 2027');
    expect(monthName('2025-12', now)).toBe('December 2025');
    expect(formatDay('2027-12-08', now)).toBe('8 Dec 2027');
  });
});
