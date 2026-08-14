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

  newEmptyContainer(): jsonValue {
    return [];
  }

  containerFor(parent: jsonValue, emptyChild: jsonValue): jsonValue {
    if (!Array.isArray(parent)) {
      return emptyChild;
    }

    const existing = parent[this.index];

    if (
      existing !== undefined &&
      existing !== null &&
      typeof existing === 'object' &&
      Array.isArray(existing) === Array.isArray(emptyChild)
    ) {
      return existing;
    }

    this.assignInto(parent, emptyChild);
    return emptyChild;
  }

  assignInto(parent: jsonValue, value: jsonValue): void {
    if (!Array.isArray(parent)) {
      return;
    }

    // A skipped position becomes an explicit null: JSON has no notion of a hole.
    while (parent.length < this.index) {
      parent.push(null);
    }

    parent[this.index] = value;
  }
}
