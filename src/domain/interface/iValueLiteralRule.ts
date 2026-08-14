import { type literalInterpretation } from '../vo/literalInterpretation.js';

/**
 * One rule from the value literal table in the specification.
 *
 * Rules are consulted in the order the specification lists them; the first to
 * claim the text wins. A rule reports both outcomes through one call so no
 * caller has to ask "does this match?" before asking "what is it?".
 */
export interface IValueLiteralRule {
  interpret(text: string): literalInterpretation;
}
