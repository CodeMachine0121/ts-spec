import { type apiResponse } from './apiResponse.js';

/**
 * What came of attempting one call.
 *
 * A timeout and a refused connection are outcomes rather than exceptions: they
 * fail one scenario and the run carries on, which is not something a thrown
 * error would express without every caller remembering to catch it.
 */
export type apiCallOutcome =
  | { readonly kind: 'responded'; readonly response: apiResponse }
  | {
      readonly kind: 'timedOut';
      readonly url: string;
      readonly timeoutMilliseconds: number;
    }
  | { readonly kind: 'connectionFailed'; readonly url: string; readonly cause: string };
