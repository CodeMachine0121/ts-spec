import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * Demands a string, array, or object that has something in it.
 *
 * Emptiness is only meaningful for those three, so a number or a boolean is
 * reported as inapplicable rather than quietly passing or quietly failing — the
 * assertion was written under a misunderstanding, and saying so is more useful
 * than a verdict.
 *
 * Whitespace counts as content: whether " " is acceptable is the API's business,
 * and an assertion that silently trimmed would hide a real difference.
 */
export class NotEmptyExpectation implements IExpectation {
  readonly description: jsonValue = '@notEmpty';

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    const value = resolution.value;

    if (typeof value === 'string') {
      return value.length > 0
        ? { held: true }
        : { held: false, failureReason: 'the value is an empty string' };
    }

    if (Array.isArray(value)) {
      return value.length > 0
        ? { held: true }
        : { held: false, failureReason: 'the value is an empty array' };
    }

    if (value !== null && typeof value === 'object') {
      return Object.keys(value).length > 0
        ? { held: true }
        : { held: false, failureReason: 'the value is an empty object' };
    }

    return {
      held: false,
      failureReason: 'emptiness applies only to strings, arrays, and objects',
    };
  }
}
