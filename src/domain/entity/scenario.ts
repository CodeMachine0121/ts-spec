import { type apiCallOutcome } from '../vo/apiCallOutcome.js';
import { type apiRequest } from '../vo/apiRequest.js';
import { type assertionResult } from '../vo/assertionResult.js';
import { type FieldAssertion } from './fieldAssertion.js';
import { type RequestHeaders } from './requestHeaders.js';
import { type RequestUrl } from './requestUrl.js';
import { type ScenarioCall } from './scenarioCall.js';
import { type StatusCodeAssertion } from './statusCodeAssertion.js';

/**
 * One independent call and everything expected of it.
 *
 * Verification never stops at the first failure: a run is most useful when it
 * says everything that is wrong at once, so every assertion is evaluated and
 * reported. A call that never happened is the one exception — there is no
 * response to assert against, so it produces a single result explaining why.
 */
export class Scenario {
  constructor(
    readonly name: string,
    readonly lineNumber: number,
    private readonly call: ScenarioCall,
    private readonly statusCodeAssertion: StatusCodeAssertion | null,
    private readonly fieldAssertions: readonly FieldAssertion[],
  ) {}

  buildApiRequest(requestUrl: RequestUrl, headers: RequestHeaders): apiRequest {
    return this.call.buildApiRequest(requestUrl, headers);
  }

  verify(outcome: apiCallOutcome): readonly assertionResult[] {
    if (outcome.kind === 'timedOut') {
      return [
        {
          kind: 'call',
          fieldPath: null,
          passed: false,
          expected: 'a response',
          actual: 'no response',
          failureReason: `the request to ${outcome.url} did not answer within ${String(outcome.timeoutMilliseconds)} ms`,
        },
      ];
    }

    if (outcome.kind === 'connectionFailed') {
      return [
        {
          kind: 'call',
          fieldPath: null,
          passed: false,
          expected: 'a response',
          actual: 'no response',
          failureReason: `the request to ${outcome.url} could not be made: ${outcome.cause}`,
        },
      ];
    }

    const statusResults =
      this.statusCodeAssertion === null
        ? []
        : [this.statusCodeAssertion.verify(outcome.response.statusCode)];

    return [
      ...statusResults,
      ...this.fieldAssertions.map((assertion) => assertion.verify(outcome.response.body)),
    ];
  }
}
