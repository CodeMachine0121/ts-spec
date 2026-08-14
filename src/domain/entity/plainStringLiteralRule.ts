import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type literalInterpretation } from '../vo/literalInterpretation.js';

/**
 * Claims whatever the earlier rules declined.
 *
 * Consulted last, so it always matches. Padding is dropped because a table pads
 * for alignment; anyone who needs surrounding whitespace writes the value in
 * quotes, which an earlier rule has already claimed.
 */
export class PlainStringLiteralRule implements IValueLiteralRule {
  interpret(text: string): literalInterpretation {
    return { matched: true, value: text.trim() };
  }
}
