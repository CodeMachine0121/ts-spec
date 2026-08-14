/**
 * Whether one expectation held, and why not when it did not.
 *
 * The reason is written for the person reading a failed run, so it explains the
 * kind of failure — a missing path reads differently from a wrong value.
 */
export type expectationOutcome =
  { readonly held: true } | { readonly held: false; readonly failureReason: string };
