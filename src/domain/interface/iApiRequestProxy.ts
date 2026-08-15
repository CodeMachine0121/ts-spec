import { type apiCallOutcome } from '../vo/apiCallOutcome.js';
import { type apiRequest } from '../vo/apiRequest.js';

/**
 * Performs one call against the API under specification.
 *
 * Never throws for a call that failed: a timeout or a refused connection comes
 * back as an outcome, so one unreachable endpoint fails its own scenario and the
 * rest of the run still happens.
 */
export interface IApiRequestProxy {
  send(request: apiRequest, timeoutMilliseconds: number): Promise<apiCallOutcome>;
}
