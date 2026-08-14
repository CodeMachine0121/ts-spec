import { type FieldPath } from '../entity/fieldPath.js';
import { type jsonValue } from './jsonValue.js';

/**
 * One row of a request body table, after its path has been read and its value
 * has been given a type. Both were settled while the specification was parsed,
 * so assembling a body cannot fail.
 */
export type requestBodyRow = {
  readonly fieldPath: FieldPath;
  readonly value: jsonValue;
};
