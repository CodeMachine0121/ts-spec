import { type Step } from '@cucumber/messages';
import { type namedParameter } from '../../domain/vo/namedParameter.js';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';
import { StepTable } from './stepTable.js';

const sentencePattern = /^the path parameters are$/i;
const headings: readonly [string, string] = ['name', 'value'];

/**
 * `When the path parameters are` — the values for the `{name}` placeholders in
 * the path. Whether they correspond is settled by the draft, once the whole
 * scenario has been read.
 */
export class PathParameterSentence {
  readonly block: stepBlock = 'when';
  readonly form = 'When the path parameters are';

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

    draft.recordPathParameters(parameters, step.location.line);
  }

  matches(text: string): boolean {
    return sentencePattern.test(text);
  }
}
