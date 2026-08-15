import { type Step } from '@cucumber/messages';
import { FieldPath } from '../../domain/entity/fieldPath.js';
import { FieldPathReader } from '../../domain/entity/fieldPathReader.js';
import { ValueLiteral } from '../../domain/entity/valueLiteral.js';
import { type requestBodyRow } from '../../domain/vo/requestBodyRow.js';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';
import { StepTable } from './stepTable.js';

const sentencePattern = /^the request body is$/i;
const headings: readonly [string, string] = ['field', 'value'];

/**
 * `When the request body is` — a flat table that becomes whatever nesting its
 * paths imply.
 *
 * An assertion token here is refused: `@exists` describes a response, and a
 * request that sent the literal text `@exists` is never what was meant.
 */
export class RequestBodySentence {
  readonly block: stepBlock = 'when';
  readonly form = 'When the request body is';

  constructor(
    private readonly stepTable: StepTable = new StepTable(),
    private readonly fieldPathReader: FieldPathReader = new FieldPathReader(),
    private readonly valueLiteral: ValueLiteral = new ValueLiteral(),
  ) {}

  applyTo(draft: ScenarioDraft, step: Step): void {
    const reading = this.stepTable.read(step, headings);
    const lineNumber = step.location.line;

    if (!reading.read) {
      draft.noteProblem(lineNumber, reading.reason);
      return;
    }

    const rows: requestBodyRow[] = [];

    for (const row of reading.rows) {
      if (row.right.trim().startsWith('@')) {
        draft.noteProblem(
          row.lineNumber,
          `"${row.right.trim()}" is an assertion token, which describes a response. A request body holds values only.`,
        );
        continue;
      }

      const pathReading = this.fieldPathReader.read(row.left);

      if (!pathReading.readable) {
        draft.noteProblem(row.lineNumber, pathReading.reason);
        continue;
      }

      rows.push({
        fieldPath: new FieldPath(row.left.trim(), pathReading.segments),
        value: this.valueLiteral.interpret(row.right),
      });
    }

    draft.recordBody(rows, lineNumber);
  }

  matches(text: string): boolean {
    return sentencePattern.test(text);
  }
}
