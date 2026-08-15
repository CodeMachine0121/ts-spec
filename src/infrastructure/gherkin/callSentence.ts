import { type Step } from '@cucumber/messages';
import { RoutingPath } from '../../domain/entity/routingPath.js';
import { type httpMethod } from '../../domain/vo/httpMethod.js';
import { type ScenarioDraft } from './scenarioDraft.js';
import { type stepBlock } from './stepBlock.js';

const callPattern = /^i call ([a-z]+)\s+(\S+)$/i;
const supportedMethods: readonly httpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** `Given I call <METHOD> <path>` — the one sentence every scenario must have. */
export class CallSentence {
  readonly block: stepBlock = 'given';
  readonly form = 'Given I call <METHOD> <path>';

  matches(text: string): boolean {
    return callPattern.test(text);
  }

  applyTo(draft: ScenarioDraft, step: Step): void {
    const match = callPattern.exec(step.text.trim());
    const lineNumber = step.location.line;

    if (match === null) {
      return;
    }

    const writtenMethod = (match[1] ?? '').toUpperCase();
    const writtenPath = match[2] ?? '';
    const method = supportedMethods.find((candidate) => candidate === writtenMethod);

    if (method === undefined) {
      draft.noteProblem(
        lineNumber,
        `"${writtenMethod}" is not a method this tool can send. The methods are ${supportedMethods.join(', ')}.`,
      );
      return;
    }

    if (!writtenPath.startsWith('/')) {
      draft.noteProblem(
        lineNumber,
        `The path "${writtenPath}" must begin with "/". The base url is supplied at the command line, so only the path belongs here.`,
      );
      return;
    }

    draft.recordCall(method, new RoutingPath(writtenPath), lineNumber);
  }
}
