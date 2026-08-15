import { type specProblem } from '../vo/specProblem.js';
import { type featureSpecResultDto } from './featureSpecResultDto.js';
import { type runSummaryDto } from './runSummaryDto.js';

/**
 * Everything one invocation produced.
 *
 * A non-empty `parseProblems` means nothing ran: the specification was wrong, so
 * `featureSpecs` is empty and the summary is all zeroes. Keeping both in one
 * shape lets a single reporter render either outcome, and lets the command
 * decide an exit code without asking anything else.
 */
export type specRunResultDto = {
  readonly startedAt: string;
  readonly durationMilliseconds: number;
  readonly baseUrl: string;
  readonly parseProblems: readonly specProblem[];
  readonly featureSpecs: readonly featureSpecResultDto[];
  readonly summary: runSummaryDto;
};
