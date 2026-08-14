import { describe, expect, it } from 'vitest';
import { JsonEquality } from '@/domain/entity/jsonEquality';
import { LiteralExpectation } from '@/domain/entity/literalExpectation';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

const expectationFor = (expectedValue: Parameters<JsonEquality['areEqual']>[0]) =>
  new LiteralExpectation(expectedValue, new JsonEquality());

describe('literal expectation', () => {
  it('holds when the value matches exactly', () => {
    expect(expectationFor('James').verify({ found: true, value: 'James' })).toEqual({ held: true });
    expect(expectationFor(201).verify({ found: true, value: 201 })).toEqual({ held: true });
    expect(expectationFor(null).verify({ found: true, value: null })).toEqual({ held: true });
  });

  it('fails when the response stringifies what was promised as a number', () => {
    const outcome = expectationFor(1).verify({ found: true, value: '1' });

    expect(outcome.held).toBe(false);
  });

  it('holds for a matching structure regardless of key order', () => {
    expect(expectationFor({ a: 1, b: 2 }).verify({ found: true, value: { b: 2, a: 1 } })).toEqual({
      held: true,
    });
  });

  it('fails when the path is absent, and says so rather than blaming the value', () => {
    const outcome = expectationFor('James').verify({ found: false });

    expect(failureReasonOf(outcome)).toMatch(/does not exist/i);
  });

  it('reports the expected value for the run report', () => {
    expect(expectationFor('James').description).toBe('James');
  });
});
