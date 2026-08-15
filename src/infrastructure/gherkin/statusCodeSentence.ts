import { type Step } from '@cucumber/messages';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';

const sentencePattern = /^the status code should be (\d{3})$/i;

/** `Then the status code should be <code>` — an exact comparison. */
export class StatusCodeSentence {
  readonly block: stepBlock = 'then';
  readonly form = 'Then the status code should be <code>';

  matches(text: string): boolean {
    return sentencePattern.test(text);
  }

  applyTo(draft: ScenarioDraft, step: Step): void {
    const match = sentencePattern.exec(step.text.trim());

    if (match === null) {
      return;
    }

    draft.recordStatusCode(Number(match[1]), step.location.line);
  }
}
