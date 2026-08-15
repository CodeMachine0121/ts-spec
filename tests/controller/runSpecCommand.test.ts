import { describe, expect, it } from 'vitest';
import { RunSpecCommand } from '@/controller/runSpecCommand';
import { type specRunResultDto } from '@/domain/dto/specRunResultDto';
import { type runSummaryDto } from '@/domain/dto/runSummaryDto';
import { allPassedExitCode, scenarioFailedExitCode, usageErrorExitCode } from '@/shared/exitCode';

const summaryWith = (failedScenarioCount: number): runSummaryDto => ({
  featureSpecCount: 1,
  scenarioCount: 3,
  passedScenarioCount: 3 - failedScenarioCount,
  failedScenarioCount,
  assertionCount: 9,
  passedAssertionCount: 9,
  failedAssertionCount: 0,
});

const resultWith = (
  failedScenarioCount: number,
  parseProblems: specRunResultDto['parseProblems'] = [],
): specRunResultDto => ({
  startedAt: '2026-08-15T00:00:00.000Z',
  durationMilliseconds: 12,
  baseUrl: 'http://localhost:3000',
  parseProblems,
  featureSpecs: [],
  summary: summaryWith(failedScenarioCount),
});

/**
 * The exit code is the only thing CI reads, and the three codes mean different
 * things: a wrong specification never ran, while a failing scenario did.
 */
describe('choosing an exit code', () => {
  it('reports success when every scenario passed', () => {
    expect(new RunSpecCommand().exitCodeFor(resultWith(0))).toBe(allPassedExitCode);
  });

  it('reports a failure when any scenario failed', () => {
    expect(new RunSpecCommand().exitCodeFor(resultWith(1))).toBe(scenarioFailedExitCode);
  });

  it('reports a usage error when the specification could not be read, whatever the totals say', () => {
    const result = resultWith(0, [
      {
        filePath: 'specs/users.feature',
        lineNumber: 5,
        scenarioName: 'create a user',
        message: 'that is not a built-in sentence',
      },
    ]);

    expect(new RunSpecCommand().exitCodeFor(result)).toBe(usageErrorExitCode);
  });
});

describe('reading the command line', () => {
  it('reads patterns, base url, headers, and the options that shape a run', () => {
    const request = new RunSpecCommand().readRequest([
      'node',
      'ts-spec',
      'specs/users.feature',
      'specs/orders.feature',
      '--base-url',
      'https://staging.example.com',
      '--header',
      'Authorization: Bearer token: with colons',
      '--header',
      'X-Tenant-Id: acme',
      '--timeout',
      '5000',
      '--output',
      'report.json',
      '--verbose',
    ]);

    expect(request.patterns).toEqual(['specs/users.feature', 'specs/orders.feature']);
    expect(request.baseUrl).toBe('https://staging.example.com');
    expect(request.headers).toEqual([
      { name: 'Authorization', value: 'Bearer token: with colons' },
      { name: 'X-Tenant-Id', value: 'acme' },
    ]);
    expect(request.timeoutMilliseconds).toBe(5000);
    expect(request.outputPath).toBe('report.json');
    expect(request.verbose).toBe(true);
  });

  it('defaults the timeout, and asks for no report when none was named', () => {
    const request = new RunSpecCommand().readRequest([
      'node',
      'ts-spec',
      'specs/users.feature',
      '--base-url',
      'http://localhost:3000',
    ]);

    expect(request.timeoutMilliseconds).toBe(30000);
    expect(request.outputPath).toBeNull();
    expect(request.verbose).toBe(false);
    expect(request.headers).toEqual([]);
  });
});
