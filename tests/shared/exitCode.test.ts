import { describe, expect, it } from 'vitest';
import { allPassedExitCode, scenarioFailedExitCode, usageErrorExitCode } from '@/shared/exitCode';

describe('exit code', () => {
  it('reports success as zero so a passing run does not block a pipeline', () => {
    expect(allPassedExitCode).toBe(0);
  });

  it('separates a failing scenario from a wrong invocation', () => {
    expect(scenarioFailedExitCode).toBe(1);
    expect(usageErrorExitCode).toBe(2);
    expect(scenarioFailedExitCode).not.toBe(usageErrorExitCode);
  });
});
