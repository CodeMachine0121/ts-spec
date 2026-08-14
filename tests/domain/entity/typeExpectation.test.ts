import { describe, expect, it } from 'vitest';
import { TypeExpectation } from '@/domain/entity/typeExpectation';
import { StringJsonType } from '@/domain/entity/stringJsonType';
import { NumberJsonType } from '@/domain/entity/numberJsonType';
import { BooleanJsonType } from '@/domain/entity/booleanJsonType';
import { ArrayJsonType } from '@/domain/entity/arrayJsonType';
import { ObjectJsonType } from '@/domain/entity/objectJsonType';
import { NullJsonType } from '@/domain/entity/nullJsonType';
import { type jsonValue } from '@/domain/vo/jsonValue';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

const holdsFor = (expectation: TypeExpectation, value: jsonValue): boolean =>
  expectation.verify({ found: true, value }).held;

describe('type expectation', () => {
  it('recognises a string and nothing else', () => {
    const expectation = new TypeExpectation(new StringJsonType());

    expect(holdsFor(expectation, 'James')).toBe(true);
    expect(holdsFor(expectation, '')).toBe(true);
    expect(holdsFor(expectation, 1)).toBe(false);
    expect(holdsFor(expectation, null)).toBe(false);
  });

  it('recognises a number and nothing else', () => {
    const expectation = new TypeExpectation(new NumberJsonType());

    expect(holdsFor(expectation, 0)).toBe(true);
    expect(holdsFor(expectation, -4.5)).toBe(true);
    expect(holdsFor(expectation, '1')).toBe(false);
    expect(holdsFor(expectation, true)).toBe(false);
  });

  it('recognises a boolean and nothing else', () => {
    const expectation = new TypeExpectation(new BooleanJsonType());

    expect(holdsFor(expectation, false)).toBe(true);
    expect(holdsFor(expectation, 0)).toBe(false);
    expect(holdsFor(expectation, 'true')).toBe(false);
  });

  it('recognises an array and nothing else', () => {
    const expectation = new TypeExpectation(new ArrayJsonType());

    expect(holdsFor(expectation, [])).toBe(true);
    expect(holdsFor(expectation, [1, 2])).toBe(true);
    expect(holdsFor(expectation, {})).toBe(false);
    expect(holdsFor(expectation, null)).toBe(false);
  });

  it('recognises an object, counting neither an array nor null as one', () => {
    const expectation = new TypeExpectation(new ObjectJsonType());

    expect(holdsFor(expectation, {})).toBe(true);
    expect(holdsFor(expectation, { a: 1 })).toBe(true);
    expect(holdsFor(expectation, [])).toBe(false);
    expect(holdsFor(expectation, null)).toBe(false);
  });

  it('recognises null and nothing else', () => {
    const expectation = new TypeExpectation(new NullJsonType());

    expect(holdsFor(expectation, null)).toBe(true);
    expect(holdsFor(expectation, 0)).toBe(false);
    expect(holdsFor(expectation, '')).toBe(false);
    expect(holdsFor(expectation, false)).toBe(false);
  });

  it('names the type it wanted when it fails', () => {
    const expectation = new TypeExpectation(new NumberJsonType());

    expect(failureReasonOf(expectation.verify({ found: true, value: '1' }))).toMatch(/a number/i);
  });

  it('fails when the path is not there', () => {
    const expectation = new TypeExpectation(new StringJsonType());

    expect(failureReasonOf(expectation.verify({ found: false }))).toMatch(/does not exist/i);
  });

  it('reads as its token in a report', () => {
    expect(new TypeExpectation(new StringJsonType()).description).toBe('@isString');
    expect(new TypeExpectation(new ObjectJsonType()).description).toBe('@isObject');
  });
});
