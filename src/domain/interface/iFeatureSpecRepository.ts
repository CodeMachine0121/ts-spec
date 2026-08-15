import { type specReadOutcome } from '../vo/specReadOutcome.js';

/**
 * Where feature specifications come from.
 *
 * Reading is all-or-nothing across every pattern, because the specification is
 * checked in full before anything is called. Whatever knows about Gherkin, globs,
 * and the file system lives behind this.
 */
export interface IFeatureSpecRepository {
  readAll(patterns: readonly string[]): Promise<specReadOutcome>;
}
