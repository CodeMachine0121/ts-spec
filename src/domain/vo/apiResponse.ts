import { type responseBody } from './responseBody.js';

/**
 * A response that actually arrived. The duration is measured where the call is
 * made, so nothing in the domain has to read a clock.
 */
export type apiResponse = {
  readonly statusCode: number;
  readonly body: responseBody;
  readonly durationMilliseconds: number;
};
