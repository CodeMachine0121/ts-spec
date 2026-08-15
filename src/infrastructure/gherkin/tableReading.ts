import { type tableRow } from './tableRow.js';

/** A step's table, or the reason it could not be read. */
export type tableReading =
  | { readonly read: true; readonly rows: readonly tableRow[] }
  | { readonly read: false; readonly reason: string };
