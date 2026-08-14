import { type jsonValue } from './jsonValue.js';

/**
 * What one literal rule makes of a piece of table text.
 *
 * A rule either claims the text and yields its typed value, or declines so the
 * next rule in specification order gets its turn.
 */
export type literalInterpretation =
  { readonly matched: true; readonly value: jsonValue } | { readonly matched: false };
