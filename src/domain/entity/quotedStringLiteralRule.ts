import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type literalInterpretation } from '../vo/literalInterpretation.js';

const quoteCharacter = '"';
const shortestQuotedText = 2;

/**
 * Claims text wrapped in a matching pair of double quotes and yields what is
 * between them.
 *
 * This is the escape hatch that forces a string: `"123"` stays the string `123`
 * rather than becoming a number. Only the outermost pair is removed, so
 * whitespace inside the quotes is content and survives.
 */
export class QuotedStringLiteralRule implements IValueLiteralRule {
  interpret(text: string): literalInterpretation {
    const normalisedText = text.trim();

    if (normalisedText.length < shortestQuotedText) {
      return { matched: false };
    }

    if (!normalisedText.startsWith(quoteCharacter) || !normalisedText.endsWith(quoteCharacter)) {
      return { matched: false };
    }

    return {
      matched: true,
      value: normalisedText.slice(1, -1),
    };
  }
}
