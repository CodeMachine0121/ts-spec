import { describe, expect, it } from 'vitest';
import { ValueLiteral } from '@/domain/entity/valueLiteral';
import { BooleanLiteralRule } from '@/domain/entity/booleanLiteralRule';

describe('value literal', () => {
  it('gives a table cell its JSON type', () => {
    const literal = new ValueLiteral();

    expect(literal.interpret('true')).toBe(true);
    expect(literal.interpret('null')).toBeNull();
    expect(literal.interpret('123')).toBe(123);
    expect(literal.interpret('James')).toBe('James');
  });

  it('lets quotes win over the number rule, which is the whole point of them', () => {
    const literal = new ValueLiteral();

    expect(literal.interpret('123')).toBe(123);
    expect(literal.interpret('"123"')).toBe('123');
  });

  it('lets quotes win over the boolean and null rules too', () => {
    const literal = new ValueLiteral();

    expect(literal.interpret('"true"')).toBe('true');
    expect(literal.interpret('"null"')).toBe('null');
  });

  it('reads a blank cell as an empty string', () => {
    const literal = new ValueLiteral();

    expect(literal.interpret('')).toBe('');
    expect(literal.interpret('   ')).toBe('');
  });

  it('refuses to guess when no rule claims the text', () => {
    const literalWithoutAFallback = new ValueLiteral([new BooleanLiteralRule()]);

    expect(() => literalWithoutAFallback.interpret('James')).toThrow(/no literal rule/i);
  });
});
