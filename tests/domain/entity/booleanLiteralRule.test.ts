import { describe, expect, it } from 'vitest';
import { BooleanLiteralRule } from '@/domain/entity/booleanLiteralRule';

describe('boolean literal rule', () => {
  it('interprets true and false', () => {
    const rule = new BooleanLiteralRule();

    expect(rule.interpret('true')).toEqual({ matched: true, value: true });
    expect(rule.interpret('false')).toEqual({ matched: true, value: false });
  });

  it('ignores case, because a table is written by hand', () => {
    const rule = new BooleanLiteralRule();

    expect(rule.interpret('TRUE')).toEqual({ matched: true, value: true });
    expect(rule.interpret('False')).toEqual({ matched: true, value: false });
  });

  it('leaves anything else to the next rule', () => {
    const rule = new BooleanLiteralRule();

    expect(rule.interpret('yes')).toEqual({ matched: false });
    expect(rule.interpret('"true"')).toEqual({ matched: false });
    expect(rule.interpret('')).toEqual({ matched: false });
  });
});
