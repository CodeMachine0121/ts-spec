import { type assertionResult } from '../vo/assertionResult.js';

/**
 * Demands a status code.
 *
 * Kept apart from a field assertion because it asks about the response envelope
 * rather than the body — which is what lets a scenario verify a status code
 * against a response that has no usable body at all.
 */
export class StatusCodeAssertion {
  constructor(private readonly expectedStatusCode: number) {}

  verify(actualStatusCode: number): assertionResult {
    const passed = actualStatusCode === this.expectedStatusCode;

    return {
      kind: 'statusCode',
      fieldPath: null,
      passed,
      expected: this.expectedStatusCode,
      actual: actualStatusCode,
      failureReason: passed ? null : 'the status code does not match',
    };
  }
}
