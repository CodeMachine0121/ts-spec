import { describe, expect, it } from 'vitest';
import { ExistsExpectation } from '@/domain/entity/existsExpectation';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

describe('exists expectation', () => {
  it('holds for any value that is actually there', () => {
    const expectation = new ExistsExpectation();

    expect(expectation.verify({ found: true, value: 'James' })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: 0 })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: false })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: '' })).toEqual({ held: true });
    expect(expectation.verify({ found: true, value: [] })).toEqual({ held: true });
  });

  it('holds for a stored null, because the field is present', () => {
    expect(new ExistsExpectation().verify({ found: true, value: null })).toEqual({ held: true });
  });

  it('fails when the path is not there at all', () => {
    expect(failureReasonOf(new ExistsExpectation().verify({ found: false }))).toMatch(
      /does not exist/i,
    );
  });

  it('reads as its token in a report', () => {
    expect(new ExistsExpectation().description).toBe('@exists');
  });
});
