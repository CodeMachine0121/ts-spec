import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * Demands that the field is not there.
 *
 * The mirror of presence, and the one expectation for which a missing path is
 * the success case. A field holding `null` fails: the API did return it.
 */
export class AbsentExpectation implements IExpectation {
  readonly description: jsonValue = '@absent';

  verify(resolution: pathResolution): expectationOutcome {
    if (resolution.found) {
      return { held: false, failureReason: 'the path is present in the response' };
    }

    return { held: true };
  }
}
