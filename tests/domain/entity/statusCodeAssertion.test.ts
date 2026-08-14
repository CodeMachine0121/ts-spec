import { describe, expect, it } from 'vitest';
import { StatusCodeAssertion } from '@/domain/entity/statusCodeAssertion';

describe('status code assertion', () => {
  it('passes when the status code is the one promised', () => {
    expect(new StatusCodeAssertion(201).verify(201)).toEqual({
      kind: 'statusCode',
      fieldPath: null,
      passed: true,
      expected: 201,
      actual: 201,
      failureReason: null,
    });
  });

  it('fails and carries both codes, so the report needs no lookup', () => {
    const result = new StatusCodeAssertion(400).verify(422);

    expect(result.passed).toBe(false);
    expect(result.expected).toBe(400);
    expect(result.actual).toBe(422);
    expect(result.failureReason).toMatch(/status code/i);
  });

  it('does not treat a related code as close enough', () => {
    expect(new StatusCodeAssertion(200).verify(204).passed).toBe(false);
    expect(new StatusCodeAssertion(404).verify(400).passed).toBe(false);
  });
});
