import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * Demands only that the field is present.
 *
 * A stored `null` counts as present: the API did return the field, and saying so
 * is different from the field being missing. This is what makes an unpredictable
 * value such as an id or a timestamp assertable at all.
 */
export class ExistsExpectation implements IExpectation {
  readonly description: jsonValue = '@exists';

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    return { held: true };
  }
}
