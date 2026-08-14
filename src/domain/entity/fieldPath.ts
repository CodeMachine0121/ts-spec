import { type IFieldPathSegment } from '../interface/iFieldPathSegment.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { type pathResolution } from '../vo/pathResolution.js';

/**
 * A path into a JSON body, as written by the user and as a sequence of steps.
 *
 * Walking stops at the first step that does not exist, so a path is either fully
 * resolved or reported missing — it never fails part-way through and never
 * throws on an unexpected shape.
 */
export class FieldPath {
  constructor(
    readonly text: string,
    private readonly segments: readonly IFieldPathSegment[],
  ) {}

  resolve(body: jsonValue): pathResolution {
    let current: jsonValue = body;

    for (const segment of this.segments) {
      const resolution = segment.resolveFrom(current);

      if (!resolution.found) {
        return { found: false };
      }

      current = resolution.value;
    }

    return { found: true, value: current };
  }

  /** The container a body must start as for this path to be written into it. */
  newRootContainer(): jsonValue {
    return this.segments[0]?.newEmptyContainer() ?? {};
  }

  /**
   * Write `value` at this path, creating whatever objects and arrays the path
   * implies along the way. Anything already in the way that cannot hold the next
   * step is replaced, because the written path is the statement of intent.
   */
  assignInto(root: jsonValue, value: jsonValue): void {
    const lastSegment = this.segments.at(-1);

    if (lastSegment === undefined) {
      return;
    }

    let current = root;

    for (let position = 0; position < this.segments.length - 1; position += 1) {
      const segment = this.segments[position];
      const nextSegment = this.segments[position + 1];

      if (segment === undefined || nextSegment === undefined) {
        return;
      }

      current = segment.containerFor(current, nextSegment.newEmptyContainer());
    }

    lastSegment.assignInto(current, value);
  }
}
