import { type Scenario } from './scenario.js';

/**
 * One `.feature` file's worth of specification.
 *
 * The file path travels with the name because every message this tool produces
 * has to say where to go and look — a scenario name alone is not locatable.
 */
export class FeatureSpec {
  constructor(
    readonly filePath: string,
    readonly name: string,
    readonly scenarios: readonly Scenario[],
  ) {}
}
