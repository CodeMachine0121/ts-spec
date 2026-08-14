/**
 * The result of putting path parameters into a routing path.
 *
 * A mismatch between placeholders and parameters is caught here, before any
 * request goes out, because it means the specification itself is wrong.
 */
export type pathSubstitution =
  | { readonly substituted: true; readonly path: string }
  | { readonly substituted: false; readonly reason: string };
