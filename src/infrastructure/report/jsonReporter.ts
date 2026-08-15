import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { type scenarioResultDto } from '../../domain/dto/scenarioResultDto.js';
import { type specRunResultDto } from '../../domain/dto/specRunResultDto.js';
import { type IReporter } from '../../domain/interface/iReporter.js';
import { type jsonValue } from '../../domain/vo/jsonValue.js';
import { type responseBody } from '../../domain/vo/responseBody.js';

/**
 * Writes the outcome of a run to a JSON file for other tooling to build on.
 *
 * Written whatever the outcome, because a failing run is exactly when the report
 * is wanted. The header values it writes are already masked — a report file is
 * as public as a CI log.
 */
export class JsonReporter implements IReporter {
  constructor(private readonly outputPath: string) {}

  async report(result: specRunResultDto): Promise<void> {
    const document: jsonValue = {
      startedAt: result.startedAt,
      durationMilliseconds: result.durationMilliseconds,
      baseUrl: result.baseUrl,
      parseProblems: result.parseProblems.map((problem) => ({
        filePath: problem.filePath,
        lineNumber: problem.lineNumber,
        scenarioName: problem.scenarioName,
        message: problem.message,
      })),
      summary: { ...result.summary },
      featureSpecs: result.featureSpecs.map((featureSpec) => ({
        filePath: featureSpec.filePath,
        name: featureSpec.name,
        scenarios: featureSpec.scenarios.map((scenario) => this.renderScenario(scenario)),
      })),
    };

    await mkdir(dirname(this.outputPath), { recursive: true });
    await writeFile(this.outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  }

  renderScenario(scenario: scenarioResultDto): jsonValue {
    return {
      name: scenario.name,
      lineNumber: scenario.lineNumber,
      passed: scenario.passed,
      durationMilliseconds: scenario.durationMilliseconds,
      request: {
        method: scenario.request.method,
        url: scenario.request.url,
        headers: { ...scenario.request.headers },
        body: scenario.request.body,
      },
      response:
        scenario.response === null
          ? null
          : {
              statusCode: scenario.response.statusCode,
              body: this.renderBody(scenario.response.body),
            },
      assertions: scenario.assertions.map((assertion) => ({
        kind: assertion.kind,
        fieldPath: assertion.fieldPath,
        passed: assertion.passed,
        expected: assertion.expected,
        actual: assertion.actual,
        failureReason: assertion.failureReason,
      })),
    };
  }

  renderBody(body: responseBody): jsonValue {
    if (body.kind === 'json') {
      return body.value;
    }

    return body.kind === 'empty' ? null : body.rawText;
  }
}
