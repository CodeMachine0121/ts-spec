import { type IFieldPathSegment } from '../interface/iFieldPathSegment.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/** A step into an array by position. */
export class ArrayIndexSegment implements IFieldPathSegment {
  constructor(readonly index: number) {}

  get description(): string {
    return `[${String(this.index)}]`;
  }

  resolveFrom(container: jsonValue): pathResolution {
    if (!Array.isArray(container)) {
      return { found: false };
    }

    const value = container[this.index];

    if (value === undefined) {
      return { found: false };
    }

    return { found: true, value };
  }
}
