import colours from 'picocolors';
import { type scenarioResultDto } from '../../domain/dto/scenarioResultDto.js';
import { type assertionResult } from '../../domain/vo/assertionResult.js';
import { type responseBody } from '../../domain/vo/responseBody.js';

/** How much of an unusable body is worth putting in front of the reader. */
const rawBodyExcerptLength = 500;

/**
 * Renders one scenario for a terminal.
 *
 * A failure prints the request that actually went out and the response that came
 * back, because the whole point is to locate the problem without reaching for a
 * debugger or adding logging. A pass prints one line — unless the reader asked
 * for everything.
 */
export class ScenarioRenderer {
  render(scenario: scenarioResultDto, verbose: boolean): readonly string[] {
    const mark = scenario.passed ? colours.green('✓') : colours.red('✗');
    const name = scenario.passed ? scenario.name : colours.red(scenario.name);
    const duration = colours.dim(`(${String(scenario.durationMilliseconds)}ms)`);
    const heading = `  ${mark} ${name} ${duration}`;

    if (scenario.passed && !verbose) {
      return [heading];
    }

    return [heading, '', ...this.renderDetail(scenario), ''];
  }

  renderDetail(scenario: scenarioResultDto): readonly string[] {
    const headerLines = Object.entries(scenario.request.headers).map(
      ([name, value]) => `        ${name}: ${value}`,
    );

    const bodyLines =
      scenario.request.body === null
        ? []
        : ['      Body:', `        ${JSON.stringify(scenario.request.body)}`];

    const responseLines =
      scenario.response === null
        ? ['      Response: none']
        : [
            `      Response: ${String(scenario.response.statusCode)}`,
            `        ${this.renderBody(scenario.response.body)}`,
          ];

    return [
      `      ${scenario.request.method} ${scenario.request.url}`,
      ...(headerLines.length === 0 ? [] : ['      Headers:', ...headerLines]),
      ...bodyLines,
      '',
      ...responseLines,
      '',
      '      Assertions:',
      ...scenario.assertions.flatMap((assertion) => this.renderAssertion(assertion)),
    ];
  }

  renderAssertion(assertion: assertionResult): readonly string[] {
    const subject = assertion.fieldPath ?? assertion.kind;

    if (assertion.passed) {
      return [`        ${colours.green('✓')} ${subject} → ${JSON.stringify(assertion.expected)}`];
    }

    return [
      `        ${colours.red('✗')} ${subject}${assertion.failureReason === null ? '' : ` — ${assertion.failureReason}`}`,
      `            expected: ${JSON.stringify(assertion.expected)}`,
      `            actual:   ${JSON.stringify(assertion.actual)}`,
    ];
  }

  renderBody(body: responseBody): string {
    if (body.kind === 'empty') {
      return colours.dim('<no body>');
    }

    if (body.kind === 'nonJson') {
      return `${colours.dim('<not json>')} ${body.rawText.slice(0, rawBodyExcerptLength)}`;
    }

    return JSON.stringify(body.value);
  }
}
