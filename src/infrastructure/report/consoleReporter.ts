import colours from 'picocolors';
import { type specRunResultDto } from '../../domain/dto/specRunResultDto.js';
import { type IReporter } from '../../domain/interface/iReporter.js';
import { type specProblem } from '../../domain/vo/specProblem.js';
import { ScenarioRenderer } from './scenarioRenderer.js';

/**
 * Writes the outcome of a run to a terminal.
 *
 * Colour comes from picocolors, which turns itself off when nothing is attached
 * to the output — so a CI log stays readable without this class knowing whether
 * it is talking to a person.
 *
 * A run that could not start reports only its parse problems: listing scenarios
 * that never ran under a specification that does not parse would be noise.
 */
export class ConsoleReporter implements IReporter {
  constructor(
    private readonly verbose = false,
    private readonly write: (text: string) => void = (text) => process.stdout.write(text),
    private readonly scenarioRenderer: ScenarioRenderer = new ScenarioRenderer(),
  ) {}

  report(result: specRunResultDto): Promise<void> {
    const lines =
      result.parseProblems.length > 0
        ? this.renderProblems(result.parseProblems)
        : this.renderRun(result);

    this.write(`${lines.join('\n')}\n`);

    return Promise.resolve();
  }

  renderProblems(problems: readonly specProblem[]): readonly string[] {
    const heading = colours.red(
      `${String(problems.length)} problem${problems.length === 1 ? '' : 's'} in the specification; nothing was run.`,
    );

    return [
      '',
      heading,
      '',
      ...problems.flatMap((problem) => [
        `  ${colours.red('✗')} ${this.locationOf(problem)}`,
        `      ${problem.message}`,
      ]),
      '',
    ];
  }

  locationOf(problem: specProblem): string {
    const line = problem.lineNumber === null ? '' : `:${String(problem.lineNumber)}`;
    const scenario = problem.scenarioName === null ? '' : `  (${problem.scenarioName})`;

    return `${problem.filePath}${line}${scenario}`;
  }

  renderRun(result: specRunResultDto): readonly string[] {
    const featureLines = result.featureSpecs.flatMap((featureSpec) => [
      '',
      colours.bold(featureSpec.filePath),
      ...featureSpec.scenarios.flatMap((scenario) =>
        this.scenarioRenderer.render(scenario, this.verbose),
      ),
    ]);

    return [...featureLines, '', ...this.renderSummary(result)];
  }

  renderSummary(result: specRunResultDto): readonly string[] {
    const { summary } = result;
    const failed = summary.failedScenarioCount > 0;
    const scenarioLine = `${String(summary.scenarioCount)} scenarios (${String(summary.passedScenarioCount)} passed, ${String(summary.failedScenarioCount)} failed)`;
    const assertionLine = `${String(summary.assertionCount)} assertions (${String(summary.passedAssertionCount)} passed, ${String(summary.failedAssertionCount)} failed)`;

    return [
      failed ? colours.red(scenarioLine) : colours.green(scenarioLine),
      assertionLine,
      colours.dim(`Duration: ${String(result.durationMilliseconds)}ms`),
      '',
    ];
  }
}
