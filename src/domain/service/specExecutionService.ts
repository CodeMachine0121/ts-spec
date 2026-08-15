import { type featureSpecResultDto } from '../dto/featureSpecResultDto.js';
import { type runSummaryDto } from '../dto/runSummaryDto.js';
import { type scenarioResultDto } from '../dto/scenarioResultDto.js';
import { type specRunResultDto } from '../dto/specRunResultDto.js';
import { RequestHeaders } from '../entity/requestHeaders.js';
import { RequestUrl } from '../entity/requestUrl.js';
import { type Scenario } from '../entity/scenario.js';
import { type IApiRequestProxy } from '../interface/iApiRequestProxy.js';
import { type IFeatureSpecRepository } from '../interface/iFeatureSpecRepository.js';
import { type assertionResult } from '../vo/assertionResult.js';
import { type namedParameter } from '../vo/namedParameter.js';

const emptySummary: runSummaryDto = {
  featureSpecCount: 0,
  scenarioCount: 0,
  passedScenarioCount: 0,
  failedScenarioCount: 0,
  assertionCount: 0,
  passedAssertionCount: 0,
  failedAssertionCount: 0,
};

/**
 * Runs a whole specification: read it, call what it describes, and report what
 * held.
 *
 * Nothing is called until every file has been read, so a specification with a
 * mistake in its fifth file does not get to send the first four files' requests.
 * Execution is serial by design — these are calls against a real API, and a
 * scenario that fails is easier to understand when nothing else was in flight.
 */
export class SpecExecutionService {
  constructor(
    private readonly featureSpecRepository: IFeatureSpecRepository,
    private readonly apiRequestProxy: IApiRequestProxy,
  ) {}

  async execute(
    patterns: readonly string[],
    baseUrl: string,
    headers: readonly namedParameter[],
    timeoutMilliseconds: number,
  ): Promise<specRunResultDto> {
    const startedAt = new Date().toISOString();
    const startedAtMilliseconds = Date.now();
    const reading = await this.featureSpecRepository.readAll(patterns);

    if (!reading.read) {
      return {
        startedAt,
        durationMilliseconds: Date.now() - startedAtMilliseconds,
        baseUrl,
        parseProblems: reading.problems,
        featureSpecs: [],
        summary: emptySummary,
      };
    }

    const requestUrl = new RequestUrl(baseUrl);
    const requestHeaders = new RequestHeaders(headers);
    const featureSpecResults: featureSpecResultDto[] = [];

    for (const featureSpec of reading.featureSpecs) {
      const scenarios: scenarioResultDto[] = [];

      for (const scenario of featureSpec.scenarios) {
        scenarios.push(
          await this.runScenario(scenario, requestUrl, requestHeaders, timeoutMilliseconds),
        );
      }

      featureSpecResults.push({
        filePath: featureSpec.filePath,
        name: featureSpec.name,
        scenarios,
      });
    }

    return {
      startedAt,
      durationMilliseconds: Date.now() - startedAtMilliseconds,
      baseUrl,
      parseProblems: [],
      featureSpecs: featureSpecResults,
      summary: this.summarise(featureSpecResults),
    };
  }

  async runScenario(
    scenario: Scenario,
    requestUrl: RequestUrl,
    requestHeaders: RequestHeaders,
    timeoutMilliseconds: number,
  ): Promise<scenarioResultDto> {
    const request = scenario.buildApiRequest(requestUrl, requestHeaders);
    const startedAtMilliseconds = Date.now();
    const outcome = await this.apiRequestProxy.send(request, timeoutMilliseconds);
    const durationMilliseconds = Date.now() - startedAtMilliseconds;
    const assertions = scenario.verify(outcome);

    return {
      name: scenario.name,
      lineNumber: scenario.lineNumber,
      passed: assertions.every((assertion) => assertion.passed),
      durationMilliseconds,
      request: { ...request, headers: requestHeaders.mask(request.headers) },
      response: outcome.kind === 'responded' ? outcome.response : null,
      assertions,
    };
  }

  summarise(featureSpecResults: readonly featureSpecResultDto[]): runSummaryDto {
    const scenarios = featureSpecResults.flatMap((featureSpec) => featureSpec.scenarios);
    const assertions: readonly assertionResult[] = scenarios.flatMap(
      (scenario) => scenario.assertions,
    );

    return {
      featureSpecCount: featureSpecResults.length,
      scenarioCount: scenarios.length,
      passedScenarioCount: scenarios.filter((scenario) => scenario.passed).length,
      failedScenarioCount: scenarios.filter((scenario) => !scenario.passed).length,
      assertionCount: assertions.length,
      passedAssertionCount: assertions.filter((assertion) => assertion.passed).length,
      failedAssertionCount: assertions.filter((assertion) => !assertion.passed).length,
    };
  }
}
