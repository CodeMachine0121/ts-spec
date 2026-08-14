/**
 * Exit codes for a spec run, as defined in PRD section 5.4.
 *
 * The split is deliberate: an error meaning *the specification is wrong* stops
 * the run before a single request is sent, while an error meaning *the API is
 * wrong or unreachable* fails one scenario and lets the run continue.
 */
export type ExitCode = 0 | 1 | 2;

/** Every scenario passed. */
export const allPassedExitCode: ExitCode = 0;

/** At least one scenario failed: an assertion mismatch, a timeout, or a connection failure. */
export const scenarioFailedExitCode: ExitCode = 1;

/** The invocation or a feature file was wrong; nothing was executed. */
export const usageErrorExitCode: ExitCode = 2;
