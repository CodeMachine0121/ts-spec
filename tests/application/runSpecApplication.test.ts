import { describe, expect, it, vi } from 'vitest';
import { RunSpecApplication } from '@/application/runSpecApplication';
import { ExistsExpectation } from '@/domain/entity/existsExpectation';
import { FeatureSpec } from '@/domain/entity/featureSpec';
import { FieldAssertion } from '@/domain/entity/fieldAssertion';
import { FieldPath } from '@/domain/entity/fieldPath';
import { LiteralExpectation } from '@/domain/entity/literalExpectation';
import { JsonEquality } from '@/domain/entity/jsonEquality';
import { ObjectKeySegment } from '@/domain/entity/objectKeySegment';
import { RequestBody } from '@/domain/entity/requestBody';
import { Scenario } from '@/domain/entity/scenario';
import { ScenarioCall } from '@/domain/entity/scenarioCall';
import { StatusCodeAssertion } from '@/domain/entity/statusCodeAssertion';
import { type IApiRequestProxy } from '@/domain/interface/iApiRequestProxy';
import { type IFeatureSpecRepository } from '@/domain/interface/iFeatureSpecRepository';
import { type IReporter } from '@/domain/interface/iReporter';
import { SpecExecutionService } from '@/domain/service/specExecutionService';
import { type apiCallOutcome } from '@/domain/vo/apiCallOutcome';
import { type jsonValue } from '@/domain/vo/jsonValue';
import { type specReadOutcome } from '@/domain/vo/specReadOutcome';

/**
 * The real service and the real entities run here; only the outermost interfaces
 * are doubled. Testing the application therefore also exercises request assembly,
 * path resolution, and every assertion decision — deliberately.
 */
const scenarioNamed = (
  name: string,
  expectedStatusCode: number,
  expectedName: jsonValue,
): Scenario =>
  new Scenario(
    name,
    7,
    new ScenarioCall('GET', '/users', [], new RequestBody([])),
    new StatusCodeAssertion(expectedStatusCode),
    [
      new FieldAssertion(
        new FieldPath('name', [new ObjectKeySegment('name')]),
        new LiteralExpectation(expectedName, new JsonEquality()),
      ),
      new FieldAssertion(
        new FieldPath('id', [new ObjectKeySegment('id')]),
        new ExistsExpectation(),
      ),
    ],
  );

const readingOf = (...scenarios: readonly Scenario[]): specReadOutcome => ({
  read: true,
  featureSpecs: [new FeatureSpec('specs/users.feature', 'Users', scenarios)],
});

const respondedWith = (statusCode: number, body: jsonValue): apiCallOutcome => ({
  kind: 'responded',
  response: { statusCode, body: { kind: 'json', value: body }, durationMilliseconds: 4 },
});

const applicationOver = (
  reading: specReadOutcome,
  send: IApiRequestProxy['send'],
  report: IReporter['report'],
): RunSpecApplication => {
  const repository: IFeatureSpecRepository = { readAll: vi.fn().mockResolvedValue(reading) };

  return new RunSpecApplication(new SpecExecutionService(repository, { send }), [{ report }]);
};

describe('running a specification', () => {
  it('runs every scenario, counts what held, and hands the result to each reporter', async () => {
    const report = vi.fn<IReporter['report']>().mockResolvedValue(undefined);
    const send = vi
      .fn<IApiRequestProxy['send']>()
      .mockResolvedValue(respondedWith(200, { name: 'James', id: 1 }));
    const application = applicationOver(
      readingOf(scenarioNamed('one', 200, 'James'), scenarioNamed('two', 200, 'James')),
      send,
      report,
    );

    const result = await application.run(['specs/*.feature'], 'http://localhost:3000', [], 30000);

    expect(send).toHaveBeenCalledTimes(2);
    expect(result.summary.scenarioCount).toBe(2);
    expect(result.summary.passedScenarioCount).toBe(2);
    expect(result.summary.assertionCount).toBe(6);
    expect(result.summary.passedAssertionCount).toBe(6);
    expect(report).toHaveBeenCalledWith(result);
  });

  it('keeps running after a scenario fails, and still reports every assertion in it', async () => {
    const report = vi.fn<IReporter['report']>().mockResolvedValue(undefined);
    const send = vi
      .fn<IApiRequestProxy['send']>()
      .mockResolvedValue(respondedWith(500, { name: 'Someone else' }));
    const application = applicationOver(
      readingOf(scenarioNamed('first', 200, 'James'), scenarioNamed('second', 200, 'James')),
      send,
      report,
    );

    const result = await application.run(['specs/*.feature'], 'http://localhost:3000', [], 30000);
    const [firstScenario] = result.featureSpecs[0]?.scenarios ?? [];

    expect(send).toHaveBeenCalledTimes(2);
    expect(result.summary.failedScenarioCount).toBe(2);
    expect(firstScenario?.assertions).toHaveLength(3);
    expect(firstScenario?.assertions.filter((assertion) => assertion.passed)).toHaveLength(0);
  });

  it('sends nothing at all when the specification could not be read', async () => {
    const report = vi.fn<IReporter['report']>().mockResolvedValue(undefined);
    const send = vi.fn<IApiRequestProxy['send']>();
    const application = applicationOver(
      {
        read: false,
        problems: [
          {
            filePath: 'specs/users.feature',
            lineNumber: 5,
            scenarioName: 'create a user',
            message: 'that is not a built-in sentence',
          },
        ],
      },
      send,
      report,
    );

    const result = await application.run(['specs/*.feature'], 'http://localhost:3000', [], 30000);

    expect(send).not.toHaveBeenCalled();
    expect(result.parseProblems).toHaveLength(1);
    expect(result.featureSpecs).toHaveLength(0);
    expect(result.summary.scenarioCount).toBe(0);
    expect(report).toHaveBeenCalledOnce();
  });

  it('fails a scenario whose call never answered, naming the timeout and the url', async () => {
    const report = vi.fn<IReporter['report']>().mockResolvedValue(undefined);
    const send = vi.fn<IApiRequestProxy['send']>().mockResolvedValue({
      kind: 'timedOut',
      url: 'http://localhost:3000/users',
      timeoutMilliseconds: 500,
    });
    const application = applicationOver(
      readingOf(scenarioNamed('slow', 200, 'James')),
      send,
      report,
    );

    const result = await application.run(['specs/*.feature'], 'http://localhost:3000', [], 500);
    const [scenario] = result.featureSpecs[0]?.scenarios ?? [];

    expect(scenario?.passed).toBe(false);
    expect(scenario?.response).toBeNull();
    expect(scenario?.assertions[0]?.failureReason).toContain('500 ms');
    expect(scenario?.assertions[0]?.failureReason).toContain('http://localhost:3000/users');
  });

  it('masks a credential before the result can reach a reporter', async () => {
    const report = vi.fn<IReporter['report']>().mockResolvedValue(undefined);
    const send = vi
      .fn<IApiRequestProxy['send']>()
      .mockResolvedValue(respondedWith(200, { name: 'James', id: 1 }));
    const application = applicationOver(
      readingOf(scenarioNamed('one', 200, 'James')),
      send,
      report,
    );

    const result = await application.run(
      ['specs/*.feature'],
      'http://localhost:3000',
      [
        { name: 'Authorization', value: 'Bearer super-secret' },
        { name: 'X-Tenant-Id', value: 'acme' },
      ],
      30000,
    );

    expect(result.featureSpecs[0]?.scenarios[0]?.request.headers).toEqual({
      Authorization: '***',
      'X-Tenant-Id': 'acme',
    });
    expect(JSON.stringify(result)).not.toContain('super-secret');
    expect(send.mock.calls[0]?.[0].headers).toEqual({
      Authorization: 'Bearer super-secret',
      'X-Tenant-Id': 'acme',
    });
  });
});
