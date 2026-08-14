import { type IExpectation } from '../interface/iExpectation.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';
import { type JsonEquality } from './jsonEquality.js';

/**
 * Demands that an array holds the value, or that a string holds the text.
 *
 * Array membership is structural and type-strict, so `@contains(1)` is not
 * satisfied by `["1"]`. Searching inside a string needs the sought value to be
 * text; asking for a number inside a string is a mistake worth naming rather
 * than coercing.
 */
export class ContainsExpectation implements IExpectation {
  constructor(
    private readonly expectedElement: jsonValue,
    private readonly equality: JsonEquality,
  ) {}

  get description(): jsonValue {
    return `@contains(${JSON.stringify(this.expectedElement)})`;
  }

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    const value = resolution.value;

    if (Array.isArray(value)) {
      const holdsElement = value.some((element) =>
        this.equality.areEqual(this.expectedElement, element),
      );

      return holdsElement
        ? { held: true }
        : { held: false, failureReason: 'the array does not contain that element' };
    }

    if (typeof value === 'string') {
      if (typeof this.expectedElement !== 'string') {
        return {
          held: false,
          failureReason: 'only text can be sought inside a string',
        };
      }

      return value.includes(this.expectedElement)
        ? { held: true }
        : { held: false, failureReason: 'the string does not contain that text' };
    }

    return { held: false, failureReason: 'containment applies only to arrays and strings' };
  }
}
