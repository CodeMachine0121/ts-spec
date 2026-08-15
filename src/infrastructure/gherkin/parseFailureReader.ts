import { type specProblem } from '../../domain/vo/specProblem.js';
import { type gherkinParseFailure } from './gherkinParseFailure.js';

/**
 * Turns a thrown Gherkin syntax error into problems that say where to look.
 *
 * One malformed file usually raises several errors at once, and reporting all of
 * them beats reporting the first and making the writer run again.
 */
export class ParseFailureReader {
  read(failure: gherkinParseFailure, filePath: string): readonly specProblem[] {
    const errors = failure.errors ?? [];

    if (errors.length === 0) {
      return [{ filePath, lineNumber: null, scenarioName: null, message: failure.message }];
    }

    return errors.map((error) => ({
      filePath,
      lineNumber: error.location?.line ?? null,
      scenarioName: null,
      message: error.message ?? 'the file could not be parsed',
    }));
  }
}
