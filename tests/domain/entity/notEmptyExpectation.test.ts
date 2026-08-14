import { describe, expect, it } from 'vitest';
import { NotEmptyExpectation } from '@/domain/entity/notEmptyExpectation';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

describe('not empty expectation', () => {
  it('holds for a string, array, or object with something in it', () => {
    const expectation = new NotEmptyExpectation();

    expect(expectation.verify({ found: true, value: 'James' })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: ['one'] })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: { a: 1 } })).toEqual({ held: true });
  });

  it('fails for an empty string, array, or object', () => {
    const expectation = new NotEmptyExpectation();

    expect(failureReasonOf(expectation.verify({ found: true, value: '' }))).toMatch(/empty/i);
    expect(failureReasonOf(expectation.verify({ found: true, value: [] }))).toMatch(/empty/i);
    expect(failureReasonOf(expectation.verify({ found: true, value: {} }))).toMatch(/empty/i);
  });

  it('treats whitespace as content, since only the API knows if it matters', () => {
    expect(new NotEmptyExpectation().verify({ found: true, value: ' ' })).toEqual({ held: true });
  });

  it('says plainly that emptiness does not apply to a scalar', () => {
    const expectation = new NotEmptyExpectation();

    expect(failureReasonOf(expectation.verify({ found: true, value: 5 }))).toMatch(
      /strings, arrays, and objects/i,
    );
    expect(failureReasonOf(expectation.verify({ found: true, value: true }))).toMatch(
      /strings, arrays, and objects/i,
    );
    expect(failureReasonOf(expectation.verify({ found: true, value: null }))).toMatch(
      /strings, arrays, and objects/i,
    );
  });

  it('fails when the path is not there', () => {
    expect(failureReasonOf(new NotEmptyExpectation().verify({ found: false }))).toMatch(
      /does not exist/i,
    );
  });

  it('reads as its token in a report', () => {
    expect(new NotEmptyExpectation().description).toBe('@notEmpty');
  });
});
