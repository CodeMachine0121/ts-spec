import { type FeatureSpec } from '../entity/featureSpec.js';
import { type specProblem } from './specProblem.js';

/**
 * What came of reading every feature file named on the command line.
 *
 * All or nothing, deliberately: one unreadable file stops the whole run, so that
 * a wrong specification never gets to call half of an API before anyone notices.
 * That is why the problems come back as a list rather than one at a time.
 */
export type specReadOutcome =
  | { readonly read: true; readonly featureSpecs: readonly FeatureSpec[] }
  | { readonly read: false; readonly problems: readonly specProblem[] };
