import { type scenarioResultDto } from './scenarioResultDto.js';

/** What became of one feature file, in the order its scenarios were written. */
export type featureSpecResultDto = {
  readonly filePath: string;
  readonly name: string;
  readonly scenarios: readonly scenarioResultDto[];
};
