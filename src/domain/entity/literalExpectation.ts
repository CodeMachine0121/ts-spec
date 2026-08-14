import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';
import { type JsonEquality } from './jsonEquality.js';

/** Demands that the value equals a written literal, exactly and by type. */
export class LiteralExpectation implements IExpectation {
  constructor(
    private readonly expectedValue: jsonValue,
    private readonly equality: JsonEquality,
  ) {}

  get description(): jsonValue {
    return this.expectedValue;
  }

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    if (!this.equality.areEqual(this.expectedValue, resolution.value)) {
      return { held: false, failureReason: 'the value does not match' };
    }

    return { held: true };
  }
}
