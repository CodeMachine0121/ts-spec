import { type apiRequest } from '../vo/apiRequest.js';
import { type apiResponse } from '../vo/apiResponse.js';
import { type assertionResult } from '../vo/assertionResult.js';

/**
 * What became of one scenario.
 *
 * The request carries the **masked** reading of its headers: this shape is the
 * only one a reporter ever sees, so a credential cannot reach a terminal or a
 * report file even by accident. The response is null when the call never
 * happened at all — a timeout or a refused connection.
 */
export type scenarioResultDto = {
  readonly name: string;
  readonly lineNumber: number;
  readonly passed: boolean;
  readonly durationMilliseconds: number;
  readonly request: apiRequest;
  readonly response: apiResponse | null;
  readonly assertions: readonly assertionResult[];
};
