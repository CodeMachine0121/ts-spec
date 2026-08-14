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
}
