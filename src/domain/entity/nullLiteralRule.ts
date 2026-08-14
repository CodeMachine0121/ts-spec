import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type literalInterpretation } from '../vo/literalInterpretation.js';

/** Claims `null`, in any casing. */
export class NullLiteralRule implements IValueLiteralRule {
  interpret(text: string): literalInterpretation {
    if (text.trim().toLowerCase() === 'null') {
      return { matched: true, value: null };
    }

    return { matched: false };
  }
}
