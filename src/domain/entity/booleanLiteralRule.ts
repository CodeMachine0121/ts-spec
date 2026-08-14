import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type literalInterpretation } from '../vo/literalInterpretation.js';

/** Claims `true` and `false`, in any casing. */
export class BooleanLiteralRule implements IValueLiteralRule {
  interpret(text: string): literalInterpretation {
    const normalisedText = text.trim().toLowerCase();

    if (normalisedText === 'true') {
      return { matched: true, value: true };
    }

    if (normalisedText === 'false') {
      return { matched: true, value: false };
    }

    return { matched: false };
  }
}
