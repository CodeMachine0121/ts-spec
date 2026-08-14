import { describe, expect, it } from 'vitest';
import { AbsentExpectation } from '@/domain/entity/absentExpectation';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

describe('absent expectation', () => {
  it('holds when the path is not there', () => {
    expect(new AbsentExpectation().verify({ found: false })).toEqual({ held: true });
  });

  it('fails when the field is present, even holding null', () => {
    const expectation = new AbsentExpectation();

    expect(failureReasonOf(expectation.verify({ found: true, value: null }))).toMatch(/present/i);
    expect(failureReasonOf(expectation.verify({ found: true, value: '' }))).toMatch(/present/i);
    expect(failureReasonOf(expectation.verify({ found: true, value: 'James' }))).toMatch(
      /present/i,
    );
  });

  it('reads as its token in a report', () => {
    expect(new AbsentExpectation().description).toBe('@absent');
  });
});
