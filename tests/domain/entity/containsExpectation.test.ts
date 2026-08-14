import { describe, expect, it } from 'vitest';
import { ContainsExpectation } from '@/domain/entity/containsExpectation';
import { JsonEquality } from '@/domain/entity/jsonEquality';
import { type jsonValue } from '@/domain/vo/jsonValue';
import { failureReasonOf } from '../../support/expectationOutcomeSupport';

const expectationFor = (expectedElement: jsonValue): ContainsExpectation =>
  new ContainsExpectation(expectedElement, new JsonEquality());

describe('contains expectation', () => {
  it('holds when an array has the element', () => {
    expect(
      expectationFor('backend').verify({ found: true, value: ['backend', 'typescript'] }),
    ).toEqual({ held: true });
    expect(expectationFor(2).verify({ found: true, value: [1, 2, 3] })).toEqual({ held: true });
  });

  it('matches an element structurally, not by identity', () => {
    expect(
      expectationFor({ name: 'first' }).verify({ found: true, value: [{ name: 'first' }] }),
    ).toEqual({ held: true });
  });

  it('holds when a string has the text inside it', () => {
    expect(expectationFor('exam').verify({ found: true, value: 'a@example.com' })).toEqual({
      held: true,
    });
  });

  it('fails when neither an array nor a string has it', () => {
    expect(
      failureReasonOf(expectationFor('go').verify({ found: true, value: ['backend'] })),
    ).toMatch(/does not contain/i);
    expect(failureReasonOf(expectationFor('go').verify({ found: true, value: 'James' }))).toMatch(
      /does not contain/i,
    );
  });

  it('keeps a number distinct from its text inside an array', () => {
    expect(failureReasonOf(expectationFor(1).verify({ found: true, value: ['1'] }))).toMatch(
      /does not contain/i,
    );
  });

  it('requires the sought text to be a string when the value is one', () => {
    expect(failureReasonOf(expectationFor(1).verify({ found: true, value: 'a1b' }))).toMatch(
      /only text can be sought inside a string/i,
    );
  });

  it('says plainly that containment does not apply to a scalar or an object', () => {
    const expectation = expectationFor('a');

    expect(failureReasonOf(expectation.verify({ found: true, value: 5 }))).toMatch(
      /arrays and strings/i,
    );
    expect(failureReasonOf(expectation.verify({ found: true, value: { a: 1 } }))).toMatch(
      /arrays and strings/i,
    );
  });

  it('fails when the path is not there', () => {
    expect(failureReasonOf(expectationFor('a').verify({ found: false }))).toMatch(
      /does not exist/i,
    );
  });

  it('reads as its token, with the sought value written in', () => {
    expect(expectationFor('backend').description).toBe('@contains("backend")');
    expect(expectationFor(2).description).toBe('@contains(2)');
  });
});
