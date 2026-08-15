/**
 * The shape `@cucumber/gherkin` throws on a syntax error.
 *
 * A vendor shape, typed here at the boundary: one bad file usually produces
 * several errors at once, and each carries its own location.
 */
export type gherkinParseFailure = Error & {
  readonly errors?: readonly gherkinParseError[];
};

export type gherkinParseError = {
  readonly message?: string;
  readonly location?: { readonly line?: number };
};
