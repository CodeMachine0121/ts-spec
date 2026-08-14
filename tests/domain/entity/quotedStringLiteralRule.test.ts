import { describe, expect, it } from 'vitest';
import { QuotedStringLiteralRule } from '@/domain/entity/quotedStringLiteralRule';

describe('quoted string literal rule', () => {
  it('strips the outer quotes, which is the point of writing them', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('"James"')).toEqual({ matched: true, value: 'James' });
  });

  it('forces text that would otherwise be read as another type to stay a string', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('"123"')).toEqual({ matched: true, value: '123' });
    expect(rule.interpret('"true"')).toEqual({ matched: true, value: 'true' });
    expect(rule.interpret('"null"')).toEqual({ matched: true, value: 'null' });
  });

  it('preserves whitespace inside the quotes while ignoring it outside', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('  " padded "  ')).toEqual({ matched: true, value: ' padded ' });
  });

  it('yields an empty string for a pair of quotes', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('""')).toEqual({ matched: true, value: '' });
  });

  it('declines text that is not wrapped in a matching pair', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('"unterminated')).toEqual({ matched: false });
    expect(rule.interpret('unopened"')).toEqual({ matched: false });
    expect(rule.interpret('plain')).toEqual({ matched: false });
    expect(rule.interpret('"')).toEqual({ matched: false });
  });

  it('declines quotes that merely appear inside the text', () => {
    const rule = new QuotedStringLiteralRule();

    expect(rule.interpret('he said "hello"')).toEqual({ matched: false });
  });
});
