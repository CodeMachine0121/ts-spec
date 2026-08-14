import { type IExpectation } from '../interface/iExpectation.js';
import { type assertionResult } from '../vo/assertionResult.js';
import { type responseBody } from '../vo/responseBody.js';
import { type FieldPath } from './fieldPath.js';

/** How much of an unusable body is worth putting in front of the reader. */
const rawBodyExcerptLength = 500;

/** Stands in for a value in a report when the path was not there at all. */
const missingValueDescription = '<not found>';

/**
 * One expectation about one place in the response body.
 *
 * A body that is empty or is not JSON fails here rather than earlier, because
 * only an assertion that actually reads the body cares — which is what lets a
 * status-code-only scenario pass against an HTML error page.
 */
export class FieldAssertion {
  constructor(
    private readonly fieldPath: FieldPath,
    private readonly expectation: IExpectation,
  ) {}

  verify(body: responseBody): assertionResult {
    if (body.kind === 'empty') {
      return {
        kind: 'fieldValue',
        fieldPath: this.fieldPath.text,
        passed: false,
        expected: this.expectation.description,
        actual: missingValueDescription,
        failureReason: 'the response had no body to read',
      };
    }

    if (body.kind === 'nonJson') {
      return {
        kind: 'fieldValue',
        fieldPath: this.fieldPath.text,
        passed: false,
        expected: this.expectation.description,
        actual: missingValueDescription,
        failureReason: `the response is not JSON: ${body.rawText.slice(0, rawBodyExcerptLength)}`,
      };
    }

    const resolution = this.fieldPath.resolve(body.value);
    const outcome = this.expectation.verify(resolution);

    return {
      kind: 'fieldValue',
      fieldPath: this.fieldPath.text,
      passed: outcome.held,
      expected: this.expectation.description,
      actual: resolution.found ? resolution.value : missingValueDescription,
      failureReason: outcome.held ? null : outcome.failureReason,
    };
  }
}
