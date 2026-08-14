import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * Demands an array or string of an exact length.
 *
 * A failure reports the length that was actually there, because "expected 3" on
 * its own leaves the reader to go and count.
 */
export class LengthExpectation implements IExpectation {
  constructor(private readonly expectedLength: number) {}

  get description(): jsonValue {
    return `@length(${String(this.expectedLength)})`;
  }

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    const value = resolution.value;

    if (!Array.isArray(value) && typeof value !== 'string') {
      return { held: false, failureReason: 'length applies only to arrays and strings' };
    }

    if (value.length !== this.expectedLength) {
      return {
        held: false,
        failureReason: `the length is ${String(value.length)}, not ${String(this.expectedLength)}`,
      };
    }

    return { held: true };
  }
}
