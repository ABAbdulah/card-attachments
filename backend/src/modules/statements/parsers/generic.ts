import { toLines } from '../layout.js';
import type { PageText, ParsedStatement, ParsedTransaction, TextItem } from '../types.js';
import { kindOf, parseDate } from './csv.js';

type Column = { x: number; name: 'amount' | 'debit' | 'credit' | 'balance' };
type VisualLine = { items: TextItem[]; text: string };

export class GenericParseError extends Error {
  constructor(message: string, readonly rows: number) { super(message); }
}

const DATE_PREFIX = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|\d{1,2}[\s-][A-Za-z]{3}[a-z]*,?[\s-]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})/;
const NUMBER = /(?:\(?-?\s*(?:PKR|USD|AED|GBP|EUR|INR|Rs\.?|[$€£₹])?\s*\d[\d,]*(?:\.\d{1,2})?\s*\)?\s*(?:CR|DR)?)/gi;
const CURRENCY = /\b(PKR|USD|AED|GBP|EUR|INR|SAR|CAD|AUD|JPY)\b/i;

/** Heuristic reader for text PDFs without a known bank layout. Throws only safe, content-free reasons. */
export function parseGeneric(pages: PageText[], fallbackCurrency: string): ParsedStatement {
  const pageLines = pages.map(page => visualLines(page.items));
  const allLines = pageLines.flat();
  const currency = allLines.map(l => l.text.match(CURRENCY)?.[1]?.toUpperCase()).find(Boolean) ?? fallbackCurrency;
  const transactions: ParsedTransaction[] = [];
  let dateStarts = 0;

  for (let p = 0; p < pageLines.length; p++) {
    const lines = pageLines[p]!;
    const columns = detectColumns(lines);
    for (let i = 0; i < lines.length; i++) {
      const first = datePrefix(lines[i]!.text);
      if (!first) continue;
      dateStarts++;
      const row: VisualLine[] = [lines[i]!];
      let j = i + 1;
      while (j < lines.length && !datePrefix(lines[j]!.text) && !isFooter(lines[j]!.text)) row.push(lines[j++]!);
      const parsed = parseRow(row, first[0], columns);
      if (parsed) transactions.push(parsed);
      i = j - 1;
    }
  }

  if (transactions.length < 3 || !dateStarts || transactions.length / dateStarts < 0.7) {
    throw new GenericParseError('insufficient transaction rows', transactions.length);
  }
  try { verifyPrintedTotals(allLines, transactions); }
  catch (error) { throw new GenericParseError(error instanceof Error ? error.message : 'verification failed', transactions.length); }
  const dates = transactions.map(t => t.date).sort();
  return { bank: 'PDF import', currency, periodStart: dates[0]!, periodEnd: dates[dates.length - 1]!, transactions };
}

function visualLines(items: TextItem[]): VisualLine[] {
  const groups: TextItem[][] = [];
  for (const item of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const current = groups.at(-1);
    if (current && Math.abs(current[0]!.y - item.y) < 2) current.push(item);
    else groups.push([item]);
  }
  return groups.map(items => {
    const ordered = items.sort((a, b) => a.x - b.x);
    return { items: ordered, text: ordered.map(i => i.text).join(' ').replace(/\s+/g, ' ').trim() };
  });
}

function datePrefix(text: string): [string, string] | undefined {
  const match = DATE_PREFIX.exec(text.trim());
  if (!match) return undefined;
  const date = parseDate(match[0]);
  return date ? [match[0], date] : undefined;
}

function detectColumns(lines: VisualLine[]): Column[] {
  for (const line of lines) {
    const columns: Column[] = [];
    for (const item of line.items) {
      const label = item.text.toLowerCase().replace(/[^a-z]/g, '');
      if (/^(balance|runningbalance|closingbalance)$/.test(label)) columns.push({ x: item.x, name: 'balance' });
      else if (/^(debit|withdrawal|moneyout)$/.test(label)) columns.push({ x: item.x, name: 'debit' });
      else if (/^(credit|deposit|moneyin)$/.test(label)) columns.push({ x: item.x, name: 'credit' });
      else if (/^(amount|transactionamount|debitcredit)$/.test(label)) columns.push({ x: item.x, name: 'amount' });
    }
    if (columns.some(c => c.name === 'amount' || c.name === 'debit') && columns.some(c => c.name === 'balance' || c.name === 'credit' || c.name === 'amount')) return columns;
  }
  return [];
}

function parseRow(lines: VisualLine[], dateText: string, columns: Column[]): ParsedTransaction | undefined {
  const parsedDate = parseDate(dateText);
  if (!parsedDate) return undefined;
  const tokens = lines.flatMap(line => numericTokens(line.items));
  if (!tokens.length) return undefined;
  const debit = columns.find(c => c.name === 'debit');
  const credit = columns.find(c => c.name === 'credit');
  let chosen: { value: number; item: TextItem } | undefined;
  if (debit || credit) {
    const d = debit && nearest(tokens, debit.x);
    const c = credit && nearest(tokens, credit.x);
    if (d && d.value !== 0) chosen = { ...d, value: -Math.abs(d.value) };
    else if (c && c.value !== 0) chosen = { ...c, value: Math.abs(c.value) };
  }
  if (!chosen) {
    const amount = columns.find(c => c.name === 'amount');
    const candidate = amount && nearest(tokens, amount.x);
    if (candidate) chosen = candidate;
  }
  if (!chosen) {
    const nonBalance = tokens.filter(token => {
      const balance = columns.find(c => c.name === 'balance');
      return !balance || Math.abs(token.item.x - balance.x) > 18;
    });
    const candidate = nonBalance.at(-1);
    if (candidate) chosen = candidate;
  }
  if (!chosen || chosen.value === 0) return undefined;

  const description = lines.flatMap(line => line.items)
    .filter(item => item !== chosen!.item)
    .map(item => item.text.trim())
    .filter(text => text && !DATE_PREFIX.test(text) && !/^(CR|DR)$/i.test(text))
    .join(' ').replace(/\s+/g, ' ').trim();
  if (!description) return undefined;
  return { date: parsedDate, description, kind: kindOf(description, chosen.value), amountLocal: chosen.value };
}

function numericTokens(items: TextItem[]) {
  const found: { value: number; item: TextItem }[] = [];
  for (const item of items) {
    if (datePrefix(item.text)) continue;
    NUMBER.lastIndex = 0;
    for (const match of item.text.matchAll(NUMBER)) {
      const raw = match[0].trim();
      if (!/\d/.test(raw)) continue;
      const n = Number(raw.replace(/[^\d.]/g, ''));
      if (!Number.isFinite(n) || !n) continue;
      const negative = /^\s*-/.test(raw) || /^\s*\(/.test(raw) || /\bDR\s*$/i.test(raw);
      found.push({ value: negative ? -n : n, item });
    }
  }
  return found;
}

function nearest<T extends { item: TextItem }>(tokens: T[], x: number): T | undefined {
  return tokens.filter(t => Math.abs(t.item.x - x) < 45).sort((a, b) => Math.abs(a.item.x - x) - Math.abs(b.item.x - x))[0];
}

function isFooter(text: string) { return /^(total debit|total credit|opening balance|closing balance|page \d|statement period)/i.test(text); }

function verifyPrintedTotals(lines: VisualLine[], tx: ParsedTransaction[]) {
  const sums = { debit: tx.filter(t => t.amountLocal < 0).reduce((s, t) => s - t.amountLocal, 0), credit: tx.filter(t => t.amountLocal > 0).reduce((s, t) => s + t.amountLocal, 0) };
  for (const kind of ['debit', 'credit'] as const) {
    const line = lines.find(l => new RegExp(`total\\s+${kind}`, 'i').test(l.text));
    if (!line) continue;
    const amount = numericTokens(line.items).at(-1)?.value;
    if (amount === undefined || Math.abs(Math.abs(amount) - sums[kind]) > 0.02) throw new Error(`printed ${kind} total mismatch`);
  }
  const opening = lines.find(l => /opening balance/i.test(l.text));
  const closing = lines.find(l => /closing balance/i.test(l.text));
  if (opening && closing) {
    const open = numericTokens(opening.items).at(-1)?.value;
    const close = numericTokens(closing.items).at(-1)?.value;
    const net = tx.reduce((s, t) => s + t.amountLocal, 0);
    if (open === undefined || close === undefined || Math.abs(open + net - close) > 0.02) throw new Error('opening and closing balance mismatch');
  }
}

