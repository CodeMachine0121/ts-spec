import { type IFieldPathSegment } from '../interface/iFieldPathSegment.js';

/**
 * What the reader makes of a written field path: either the steps it denotes,
 * or a reason the text could not be read, phrased for the person who wrote it.
 */
export type fieldPathReading =
  | { readonly readable: true; readonly segments: readonly IFieldPathSegment[] }
  | { readonly readable: false; readonly reason: string };
