import { type IExpectation } from '../interface/iExpectation.js';
import { type IJsonType } from '../interface/iJsonType.js';
import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * Demands that the value has a particular JSON type.
 *
 * The type is injected rather than named by a discriminator, so this class holds
 * one verification and never branches over type names.
 */
export class TypeExpectation implements IExpectation {
  constructor(private readonly jsonType: IJsonType) {}

  get description(): jsonValue {
    return this.jsonType.tokenName;
  }

  verify(resolution: pathResolution): expectationOutcome {
    if (!resolution.found) {
      return { held: false, failureReason: 'the path does not exist in the response' };
    }

    if (!this.jsonType.matches(resolution.value)) {
      return { held: false, failureReason: `the value is not ${this.jsonType.description}` };
    }

    return { held: true };
  }
}
