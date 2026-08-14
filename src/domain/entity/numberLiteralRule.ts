import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type literalInterpretation } from '../vo/literalInterpretation.js';

/** The JSON number grammar, which is narrower than what `Number()` accepts. */
const jsonNumberPattern = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;

/**
 * Claims text that is a valid JSON number.
 *
 * The grammar is checked directly rather than deferring to `Number()`, which
 * would also swallow hexadecimal (`0x10`), leading zeros (`007`), and
 * `Infinity`. Those are not JSON numbers, so they stay ordinary string content —
 * which is almost always what someone writing a zero-padded code meant anyway.
 */
export class NumberLiteralRule implements IValueLiteralRule {
  interpret(text: string): literalInterpretation {
    const normalisedText = text.trim();

    if (!jsonNumberPattern.test(normalisedText)) {
      return { matched: false };
    }

    return { matched: true, value: Number(normalisedText) };
  }
}
