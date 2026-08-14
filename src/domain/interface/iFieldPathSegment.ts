import { type pathResolution } from '../vo/pathResolution.js';
import { type jsonValue } from '../vo/jsonValue.js';

/**
 * One step of a field path: either a key into an object or an index into an
 * array.
 *
 * Each kind knows how to step into a value and how to write itself into one, so
 * neither reading nor writing a path needs to branch on segment shape.
 */
export interface IFieldPathSegment {
  /** How this step appears in a message shown to the user. */
  readonly description: string;

  /** Step into `container`, reporting whether this step exists at all. */
  resolveFrom(container: jsonValue): pathResolution;
}
