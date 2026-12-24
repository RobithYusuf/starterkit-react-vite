import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

const column = { header: 'Value', value: (row: { v: string | number | null }) => row.v };
const cell = (v: string | number | null) => toCsv([{ v }], [column]).slice('Value\r\n'.length);

describe('toCsv', () => {
  it('escapes quotes, commas and line breaks', () => {
    expect(cell('a "b", c\nd')).toBe('"a ""b"", c\nd"');
  });

  it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', '\r=1'])('defuses the formula %j', (value) => {
    expect(cell(value).replace(/^"/, '').startsWith("'")).toBe(true);
  });

  it('defuses formulas after a semicolon, which starts a new cell in some languages', () => {
    expect(cell("x;=cmd|'/C calc'!A0;")).toBe("\"x;'=cmd|'/C calc'!A0;\"");
    expect(cell('a; b')).toBe('"a; b"');
  });

  it('leaves real numbers alone and prints null as empty', () => {
    expect(cell(-5)).toBe('-5');
    expect(cell(null)).toBe('');
  });
});
