/**
 * One row of a step's table, with the line it was written on so that anything
 * wrong with it can be reported where the reader can find it.
 */
export type tableRow = {
  readonly left: string;
  readonly right: string;
  readonly lineNumber: number;
};
