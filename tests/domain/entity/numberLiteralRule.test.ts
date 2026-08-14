import { describe, expect, it } from 'vitest';
import { NumberLiteralRule } from '@/domain/entity/numberLiteralRule';

describe('number literal rule', () => {
  it('interprets integers, decimals, negatives, and exponents', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('123')).toEqual({ matched: true, value: 123 });
    expect(rule.interpret('-4.5')).toEqual({ matched: true, value: -4.5 });
    expect(rule.interpret('1e3')).toEqual({ matched: true, value: 1000 });
    expect(rule.interpret('0')).toEqual({ matched: true, value: 0 });
  });

  it('tolerates surrounding whitespace from table alignment', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('  42  ')).toEqual({ matched: true, value: 42 });
  });

  it('declines text that merely starts with digits', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('123abc')).toEqual({ matched: false });
    expect(rule.interpret('1.2.3')).toEqual({ matched: false });
  });

  it('declines a quoted number so it can stay a string', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('"123"')).toEqual({ matched: false });
  });

  it('declines blank text rather than reading it as zero', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('')).toEqual({ matched: false });
    expect(rule.interpret('   ')).toEqual({ matched: false });
  });

  it('declines values that are not finite numbers', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('NaN')).toEqual({ matched: false });
    expect(rule.interpret('Infinity')).toEqual({ matched: false });
  });

  it('declines notations JSON has no number for, keeping them as text', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('0x10')).toEqual({ matched: false });
    expect(rule.interpret('0b101')).toEqual({ matched: false });
    expect(rule.interpret('1_000')).toEqual({ matched: false });
  });

  it('declines a zero-padded code so it survives as written', () => {
    const rule = new NumberLiteralRule();

    expect(rule.interpret('007')).toEqual({ matched: false });
  });
});
