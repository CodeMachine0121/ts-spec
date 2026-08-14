import { type expectationOutcome } from '../vo/expectationOutcome.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * What one field assertion demands of the value at its path.
 *
 * Each assertion token is its own implementation, so adding a token is adding a
 * class rather than editing a branch. Implementations receive the resolution
 * rather than the value, because whether the path existed at all is part of what
 * several of them decide on.
 */
export interface IExpectation {
  /** How the expectation reads in a run report. */
  readonly description: jsonValue;

  verify(resolution: pathResolution): expectationOutcome;
}
