import { describe, expect, it } from 'vitest';
import { PlainStringLiteralRule } from '@/domain/entity/plainStringLiteralRule';

describe('plain string literal rule', () => {
  it('takes text as written', () => {
    const rule = new PlainStringLiteralRule();

    expect(rule.interpret('James')).toEqual({ matched: true, value: 'James' });
    expect(rule.interpret('a@example.com')).toEqual({ matched: true, value: 'a@example.com' });
  });

  it('drops the padding a table uses for alignment', () => {
    const rule = new PlainStringLiteralRule();

    expect(rule.interpret('  James  ')).toEqual({ matched: true, value: 'James' });
  });

  it('reads a blank cell as an empty string', () => {
    const rule = new PlainStringLiteralRule();

    expect(rule.interpret('')).toEqual({ matched: true, value: '' });
    expect(rule.interpret('    ')).toEqual({ matched: true, value: '' });
  });

  it('claims everything, because it is the last rule consulted', () => {
    const rule = new PlainStringLiteralRule();

    expect(rule.interpret('123abc')).toEqual({ matched: true, value: '123abc' });
    expect(rule.interpret('"unterminated')).toEqual({ matched: true, value: '"unterminated' });
  });
});
