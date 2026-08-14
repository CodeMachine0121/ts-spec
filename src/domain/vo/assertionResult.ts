import { type jsonValue } from './jsonValue.js';

/**
 * The outcome of one assertion, carrying everything a report needs.
 *
 * Both the expected and the actual value travel with the result so that neither
 * a terminal nor a JSON report has to go back to the response to explain a
 * failure.
 */
export type assertionResult = {
  readonly kind: assertionKind;
  /** The written path, or null for an assertion about the response envelope. */
  readonly fieldPath: string | null;
  readonly passed: boolean;
  readonly expected: jsonValue;
  readonly actual: jsonValue;
  readonly failureReason: string | null;
};

/**
 * `call` covers a failure that stopped the call from happening at all, such as
 * a timeout or a refused connection — there was no response to assert against.
 */
export type assertionKind = 'statusCode' | 'fieldValue' | 'call';
