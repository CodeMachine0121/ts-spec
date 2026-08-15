import { type Step } from '@cucumber/messages';
import { FieldAssertion } from '../../domain/entity/fieldAssertion.js';
import { FieldPath } from '../../domain/entity/fieldPath.js';
import { FieldPathReader } from '../../domain/entity/fieldPathReader.js';
import { ExpectationReader } from './expectationReader.js';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';
import { StepTable } from './stepTable.js';

const sentencePattern = /^the response fields should be$/i;
const headings: readonly [string, string] = ['path', 'value'];

/**
 * `Then the response fields should be` — the expectations about the body.
 *
 * Only the listed paths are verified, so an extra field in the response is not a
 * failure. A scenario may write this sentence more than once; the expectations
 * accumulate.
 */
export class ResponseFieldSentence {
  readonly block: stepBlock = 'then';
  readonly form = 'Then the response fields should be';

  constructor(
    private readonly stepTable: StepTable = new StepTable(),
    private readonly fieldPathReader: FieldPathReader = new FieldPathReader(),
    private readonly expectationReader: ExpectationReader = new ExpectationReader(),
  ) {}

  applyTo(draft: ScenarioDraft, step: Step): void {
    const reading = this.stepTable.read(step, headings);

    if (!reading.read) {
      draft.noteProblem(step.location.line, reading.reason);
      return;
    }

    const assertions: FieldAssertion[] = [];

    for (const row of reading.rows) {
      const pathReading = this.fieldPathReader.read(row.left);

      if (!pathReading.readable) {
        draft.noteProblem(row.lineNumber, pathReading.reason);
        continue;
      }

      const expectation = this.expectationReader.read(row.right);

      if (!expectation.read) {
        draft.noteProblem(row.lineNumber, expectation.reason);
        continue;
      }

      assertions.push(
        new FieldAssertion(
          new FieldPath(row.left.trim(), pathReading.segments),
          expectation.expectation,
        ),
      );
    }

    draft.recordFieldAssertions(assertions);
  }

  matches(text: string): boolean {
    return sentencePattern.test(text);
  }
}
