import { type Step } from '@cucumber/messages';
import { type namedParameter } from '../../domain/vo/namedParameter.js';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';
import { StepTable } from './stepTable.js';

const sentencePattern = /^the query parameters are$/i;
const headings: readonly [string, string] = ['name', 'value'];

/**
 * `When the query parameters are` — appended to the url as text.
 *
 * The value literal rules deliberately do not apply: a query string has no
 * types, so `2` and `"2"` would be the same thing on the wire anyway.
 */
export class QueryParameterSentence {
  readonly block: stepBlock = 'when';
  readonly form = 'When the query parameters are';

  constructor(private readonly stepTable: StepTable = new StepTable()) {}

  applyTo(draft: ScenarioDraft, step: Step): void {
    const reading = this.stepTable.read(step, headings);

    if (!reading.read) {
      draft.noteProblem(step.location.line, reading.reason);
      return;
    }

    const parameters: namedParameter[] = reading.rows.map((row) => ({
      name: row.left.trim(),
      value: row.right,
    }));

    draft.recordQueryParameters(parameters, step.location.line);
  }

  matches(text: string): boolean {
    return sentencePattern.test(text);
  }
}
