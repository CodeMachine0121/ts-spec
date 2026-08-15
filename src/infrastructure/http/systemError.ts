/**
 * A platform error carrying a code such as `ECONNREFUSED`.
 *
 * A vendor shape typed at the boundary: the code is often the only readable part
 * of a network failure, because the message is empty.
 */
export type systemError = Error & { readonly code?: string };
