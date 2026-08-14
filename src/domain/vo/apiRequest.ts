import { type httpMethod } from './httpMethod.js';
import { type jsonValue } from './jsonValue.js';

/**
 * The request that actually goes out on the wire, with real header values.
 * The masked reading of the same headers is what reaches a report.
 */
export type apiRequest = {
  readonly method: httpMethod;
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: jsonValue | null;
};
