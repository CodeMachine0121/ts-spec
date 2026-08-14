/**
 * A name and a value written in a table, used for both query and path
 * parameters. Both are always text: a query string has no types, and a path
 * segment is text by construction.
 */
export type namedParameter = {
  readonly name: string;
  readonly value: string;
};
