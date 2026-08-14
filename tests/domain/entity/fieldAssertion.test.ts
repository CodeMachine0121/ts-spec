import { describe, expect, it } from 'vitest';
import { ExistsExpectation } from '@/domain/entity/existsExpectation';
import { FieldAssertion } from '@/domain/entity/fieldAssertion';
import { FieldPath } from '@/domain/entity/fieldPath';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { JsonEquality } from '@/domain/entity/jsonEquality';
import { LiteralExpectation } from '@/domain/entity/literalExpectation';
import { type IExpectation } from '@/domain/interface/iExpectation';
import { type jsonValue } from '@/domain/vo/jsonValue';

const assertionOn = (pathText: string, expectation: IExpectation): FieldAssertion => {
  const reading = new FieldPathReader().read(pathText);
  if (!reading.readable) {
    throw new Error(reading.reason);
  }
  return new FieldAssertion(new FieldPath(pathText, reading.segments), expectation);
};

const literal = (value: jsonValue): IExpectation =>
  new LiteralExpectation(value, new JsonEquality());

describe('field assertion', () => {
  it('passes when the value at the path meets the expectation', () => {
    const result = assertionOn('data.name', literal('James')).verify({
      kind: 'json',
      value: { data: { name: 'James' } },
    });

    expect(result).toEqual({
      kind: 'fieldValue',
      fieldPath: 'data.name',
      passed: true,
      expected: 'James',
      actual: 'James',
      failureReason: null,
    });
  });

  it('reports the value it actually found when the expectation is not met', () => {
    const result = assertionOn('data.name', literal('James')).verify({
      kind: 'json',
      value: { data: { name: 'Jane' } },
    });

    expect(result.passed).toBe(false);
    expect(result.expected).toBe('James');
    expect(result.actual).toBe('Jane');
  });

  it('names the path in the result so a report needs no extra context', () => {
    const result = assertionOn('data.items[0].name', literal('first')).verify({
      kind: 'json',
      value: { data: { items: [{ name: 'first' }] } },
    });

    expect(result.fieldPath).toBe('data.items[0].name');
  });

  it('marks a missing path clearly rather than reporting an absent actual value', () => {
    const result = assertionOn('data.name', literal('James')).verify({
      kind: 'json',
      value: { data: {} },
    });

    expect(result.passed).toBe(false);
    expect(result.actual).toBe('<not found>');
    expect(result.failureReason).toMatch(/does not exist/i);
  });

  it('fails against an empty body and says the response had none', () => {
    const result = assertionOn('data.name', new ExistsExpectation()).verify({ kind: 'empty' });

    expect(result.passed).toBe(false);
    expect(result.failureReason).toMatch(/no body/i);
  });

  it('fails against a body that is not json, quoting what came back instead', () => {
    const result = assertionOn('data.name', new ExistsExpectation()).verify({
      kind: 'nonJson',
      rawText: '<html><body>502 Bad Gateway</body></html>',
    });

    expect(result.passed).toBe(false);
    expect(result.failureReason).toMatch(/not json/i);
    expect(result.failureReason).toContain('502 Bad Gateway');
  });

  it('truncates a long non-json body so the terminal stays readable', () => {
    const result = assertionOn('a', new ExistsExpectation()).verify({
      kind: 'nonJson',
      rawText: 'x'.repeat(900),
    });

    expect(result.failureReason).toContain('x'.repeat(500));
    expect(result.failureReason).not.toContain('x'.repeat(501));
  });
});
