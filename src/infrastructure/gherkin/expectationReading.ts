import { type IExpectation } from '../../domain/interface/iExpectation.js';

/** What a written `value` cell turned out to demand, or why it demanded nothing. */
export type expectationReading =
  | { readonly read: true; readonly expectation: IExpectation }
  | { readonly read: false; readonly reason: string };
