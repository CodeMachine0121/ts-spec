import { type IFieldPathSegment } from '../interface/iFieldPathSegment.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/** A step into an object by key. */
export class ObjectKeySegment implements IFieldPathSegment {
  constructor(readonly key: string) {}

  get description(): string {
    return this.key;
  }

  resolveFrom(container: jsonValue): pathResolution {
    if (container === null || typeof container !== 'object' || Array.isArray(container)) {
      return { found: false };
    }

    const value = container[this.key];

    // Parsed JSON never holds `undefined`, so an absent key is the only way to
    // see one here — which makes a stored `null` distinguishable from a miss.
    if (value === undefined) {
      return { found: false };
    }

    return { found: true, value };
  }

  newEmptyContainer(): jsonValue {
    return {};
  }

  containerFor(parent: jsonValue, emptyChild: jsonValue): jsonValue {
    if (parent === null || typeof parent !== 'object' || Array.isArray(parent)) {
      return emptyChild;
    }

    const existing = parent[this.key];

    if (
      existing !== undefined &&
      existing !== null &&
      typeof existing === 'object' &&
      Array.isArray(existing) === Array.isArray(emptyChild)
    ) {
      return existing;
    }

    parent[this.key] = emptyChild;
    return emptyChild;
  }

  assignInto(parent: jsonValue, value: jsonValue): void {
    if (parent === null || typeof parent !== 'object' || Array.isArray(parent)) {
      return;
    }

    parent[this.key] = value;
  }
}
