/**
 * What came back in the body of a response.
 *
 * An API that is misbehaving often answers with an HTML error page or with
 * nothing at all, so those are ordinary states here rather than parse failures.
 * A scenario that only checks a status code can then pass regardless of which
 * one it got.
 */
import { type jsonValue } from './jsonValue.js';

export type responseBody =
  | { readonly kind: 'json'; readonly value: jsonValue }
  | { readonly kind: 'empty' }
  | { readonly kind: 'nonJson'; readonly rawText: string };
