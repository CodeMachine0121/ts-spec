import { describe, expect, it } from 'vitest';
import { LengthExpectation } from '@/domain/entity/lengthExpectation';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

describe('length expectation', () => {
  it('holds when an array has exactly that many elements', () => {
    expect(new LengthExpectation(3).verify({ found: true, value: [1, 2, 3] })).toEqual({
      held: true,
    });
    expect(new LengthExpectation(0).verify({ found: true, value: [] })).toEqual({ held: true });
  });

  it('holds when a string has exactly that many characters', () => {
    expect(new LengthExpectation(5).verify({ found: true, value: 'James' })).toEqual({
      held: true,
    });
  });

  it('fails on a different length and says what it found', () => {
    const reason = failureReasonOf(new LengthExpectation(3).verify({ found: true, value: [1, 2] }));

    expect(reason).toMatch(/2/);
  });

  it('says plainly that length does not apply to a scalar or an object', () => {
    const expectation = new LengthExpectation(1);

    expect(failureReasonOf(expectation.verify({ found: true, value: 5 }))).toMatch(
      /arrays and strings/i,
    );
    expect(failureReasonOf(expectation.verify({ found: true, value: { a: 1 } }))).toMatch(
      /arrays and strings/i,
    );
    expect(failureReasonOf(expectation.verify({ found: true, value: null }))).toMatch(
      /arrays and strings/i,
    );
  });

  it('fails when the path is not there', () => {
    expect(failureReasonOf(new LengthExpectation(1).verify({ found: false }))).toMatch(
      /does not exist/i,
    );
  });

  it('reads as its token, with the length written in', () => {
    expect(new LengthExpectation(3).description).toBe('@length(3)');
  });
});
