import { describe, expect, it } from 'vitest';
import { NullLiteralRule } from '@/domain/entity/nullLiteralRule';

describe('null literal rule', () => {
  it('interprets null in any casing', () => {
    const rule = new NullLiteralRule();

    expect(rule.interpret('null')).toEqual({ matched: true, value: null });
    expect(rule.interpret('NULL')).toEqual({ matched: true, value: null });
    expect(rule.interpret('Null')).toEqual({ matched: true, value: null });
  });

  it('leaves anything else to the next rule', () => {
    const rule = new NullLiteralRule();

    expect(rule.interpret('nil')).toEqual({ matched: false });
    expect(rule.interpret('"null"')).toEqual({ matched: false });
    expect(rule.interpret('')).toEqual({ matched: false });
  });
});
