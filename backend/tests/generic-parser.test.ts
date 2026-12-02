import { describe, expect, it } from 'vitest';
import { parsePdfPages } from '../src/modules/statements/parse.js';
import { parseGeneric } from '../src/modules/statements/parsers/generic.js';
import { parseSadapay } from '../src/modules/statements/parsers/sadapay.js';
import type { PageText, TextItem } from '../src/modules/statements/types.js';

function page(rows: string[][]): PageText {
  const items: TextItem[] = [];
  let y = 900;
  for (const row of rows) {
    for (const [x, text] of row.map((text, i) => [20 + i * 120, text] as [number, string])) items.push({ x, y, text });
    y -= 24;
  }
  return { width: 600, items };
}

describe('generic PDF statement reader', () => {
  it('reads a single signed amount column', () => {
    const parsed = parseGeneric([page([
      ['Date', 'Description', 'Amount'],
      ['04 Nov 2026', 'Netflix subscription', '-1,100.00'],
      ['05 Nov 2026', 'Spotify subscription', '-499.00'],
      ['06 Nov 2026', 'Refund from shop', '250.00'],
    ])], 'PKR');
    expect(parsed.transactions.map(t => t.amountLocal)).toEqual([-1100, -499, 250]);
    expect(parsed.periodStart).toBe('2026-11-04');
  });

  it('uses debit and credit columns and ignores the running balance', () => {
    const parsed = parseGeneric([page([
      ['Date', 'Description', 'Debit', 'Credit', 'Balance'],
      ['04/11/2026', 'Card purchase', '1,000.00', '', '20,000.00'],
      ['05/11/2026', 'Transfer received', '', '500.00', '20,500.00'],
      ['06/11/2026', 'Online purchase', '250.00', '', '20,250.00'],
    ])], 'PKR');
    expect(parsed.transactions.map(t => t.amountLocal)).toEqual([-1000, 500, -250]);
  });

  it('reads CR and DR suffixes', () => {
    const parsed = parseGeneric([page([
      ['Date', 'Description', 'Amount'],
      ['2026-11-04', 'Salary credit', '10,000.00 CR'],
      ['2026-11-05', 'Utility bill', '2,000.00 DR'],
      ['2026-11-06', 'Cafe purchase', '300.00 DR'],
    ])], 'PKR');
    expect(parsed.transactions.map(t => t.amountLocal)).toEqual([10000, -2000, -300]);
  });

  it('joins a wrapped description to its dated transaction', () => {
    const parsed = parseGeneric([page([
      ['Date', 'Description', 'Amount'],
      ['4-Nov-26', 'Online card purchase', '-100.00'],
      ['Merchant reference 42'],
      ['Nov 5, 2026', 'Coffee shop', '-200.00'],
      ['Nov 6, 2026', 'Market', '-300.00'],
    ])], 'PKR');
    expect(parsed.transactions[0]!.description).toContain('Merchant reference 42');
    expect(parsed.transactions[0]!.kind).toBe('card');
  });

  it('rejects documents without a transaction table', () => {
    expect(() => parseGeneric([page([['Welcome to your account'], ['No activity available']])], 'PKR'))
      .toThrow('insufficient transaction rows');
  });

  it('returns UNSUPPORTED_FORMAT for a readable PDF with no table and no AI reader', async () => {
    await expect(parsePdfPages([page([['Welcome to your account'], ['No activity available']])], 'PKR'))
      .rejects.toMatchObject({ status: 422, code: 'UNSUPPORTED_FORMAT' });
  });

  it('keeps the dedicated SadaPay reader ahead of the generic reader', async () => {
    const sadapay: PageText = { width: 600, items: [
      { x: 10, y: 950, text: 'IBAN PK123456789 SADA' },
      { x: 10, y: 900, text: 'from 1 Nov 2026 - 30 Nov 2026' },
      { x: 10, y: 850, text: 'Date' }, { x: 120, y: 850, text: 'Description' }, { x: 420, y: 850, text: 'Debit/Credit' },
      { x: 10, y: 800, text: '04 Nov, 2026' }, { x: 120, y: 800, text: 'Coffee Shop' }, { x: 120, y: 790, text: '(Card)' }, { x: 420, y: 800, text: '-100.00' },
      { x: 10, y: 720, text: 'Note:' },
      { x: 10, y: 700, text: 'Total debit' }, { x: 10, y: 700, text: '100.00' }, { x: 30, y: 680, text: 'Total credit' }, { x: 30, y: 680, text: '0.00' },
    ] };
    expect(() => parseSadapay([sadapay])).not.toThrow();
    expect((await parsePdfPages([sadapay], 'USD')).bank).toBe('SadaPay');
  });
});
