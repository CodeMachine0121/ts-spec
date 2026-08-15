import { type Scenario as GherkinScenario, type Step } from '@cucumber/messages';
import { type Scenario } from '../../domain/entity/scenario.js';
import { type specProblem } from '../../domain/vo/specProblem.js';
import { CallSentence } from './callSentence.js';
import { PathParameterSentence } from './pathParameterSentence.js';
import { QueryParameterSentence } from './queryParameterSentence.js';
import { RequestBodySentence } from './requestBodySentence.js';
import { ResponseFieldSentence } from './responseFieldSentence.js';
import { ScenarioDraft } from './scenarioDraft.js';
import { SentenceSuggester } from './sentenceSuggester.js';
import { StatusCodeSentence } from './statusCodeSentence.js';
import { type stepBlock, stepBlockRanks } from './stepBlock.js';
import { type stepSentence } from './stepSentence.js';

const blockKeywords: Record<string, stepBlock> = { given: 'given', when: 'when', then: 'then' };

/**
 * Reads one written scenario into the scenario it describes.
 *
 * This is where the tool's whole vocabulary is applied, and the only place that
 * knows a step is text at all — everything below it deals in entities. A
 * sentence the tool does not know is refused with the closest one it does know,
 * because a specification silently doing nothing is the failure mode this design
 * exists to avoid.
 */
export class ScenarioTranslator {
  constructor(
    private readonly sentences: readonly stepSentence[] = [
      new CallSentence(),
      new RequestBodySentence(),
      new QueryParameterSentence(),
      new PathParameterSentence(),
      new StatusCodeSentence(),
      new ResponseFieldSentence(),
    ],
    private readonly suggester: SentenceSuggester = new SentenceSuggester(),
  ) {}

  translate(
    writtenScenario: GherkinScenario,
    filePath: string,
  ): { readonly scenario: Scenario | null; readonly problems: readonly specProblem[] } {
    const draft = new ScenarioDraft(filePath, writtenScenario.name, writtenScenario.location.line);
    let currentBlock: stepBlock | null = null;
    let highestRankSoFar = -1;

    for (const step of writtenScenario.steps) {
      const block: stepBlock | null =
        blockKeywords[step.keyword.trim().toLowerCase()] ?? currentBlock;

      if (block === null) {
        draft.noteProblem(
          step.location.line,
          `"${step.keyword.trim()} ${step.text.trim()}" comes before any Given, When, or Then.`,
        );
        continue;
      }

      currentBlock = block;
      const sentence = this.sentenceFor(step);

      if (sentence === undefined) {
        draft.noteProblem(step.location.line, this.unrecognisedMessage(step));
        continue;
      }

      if (sentence.block !== block) {
        draft.noteProblem(
          step.location.line,
          `"${sentence.form}" is a ${sentence.block} sentence, but it is written under ${block}.`,
        );
        continue;
      }

      if (stepBlockRanks[block] < highestRankSoFar) {
        draft.noteProblem(
          step.location.line,
          'Steps must be written in the order Given, When, Then.',
        );
        continue;
      }

      highestRankSoFar = stepBlockRanks[block];
      sentence.applyTo(draft, step);
    }

    return { scenario: draft.toScenario(), problems: draft.problems };
  }

  sentenceFor(step: Step): stepSentence | undefined {
    const text = step.text.trim();

    return this.sentences.find((sentence) => sentence.matches(text));
  }

  unrecognisedMessage(step: Step): string {
    const forms = this.sentences.map((sentence) => sentence.form);
    const suggestion = this.suggester.suggest(step.text.trim(), forms);
    const written = `${step.keyword.trim()} ${step.text.trim()}`;

    if (suggestion === null) {
      return `"${written}" is not a built-in sentence. The sentences are: ${forms.join('; ')}.`;
    }

    return `"${written}" is not a built-in sentence. The closest one is "${suggestion}".`;
  }
}
