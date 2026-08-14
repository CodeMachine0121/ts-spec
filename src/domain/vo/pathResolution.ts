import { type jsonValue } from './jsonValue.js';

/**
 * The outcome of walking a field path into a body.
 *
 * A value that is present but `null` and a path that does not exist at all are
 * different outcomes, and several assertions turn on the difference — so this
 * is a union rather than a value that could be `undefined`.
 */
export type pathResolution =
  { readonly found: true; readonly value: jsonValue } | { readonly found: false };
