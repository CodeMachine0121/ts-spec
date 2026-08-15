/**
 * The totals of one run.
 *
 * Assertions are counted alongside scenarios because they are the finer measure
 * of what a run actually checked: "3 scenarios passed" says much less than the
 * number of expectations that held.
 */
export type runSummaryDto = {
  readonly featureSpecCount: number;
  readonly scenarioCount: number;
  readonly passedScenarioCount: number;
  readonly failedScenarioCount: number;
  readonly assertionCount: number;
  readonly passedAssertionCount: number;
  readonly failedAssertionCount: number;
};
