import { type IValueLiteralRule } from '../interface/iValueLiteralRule.js';
import { type jsonValue } from '../vo/jsonValue.js';
import { BooleanLiteralRule } from './booleanLiteralRule.js';
import { NullLiteralRule } from './nullLiteralRule.js';
import { NumberLiteralRule } from './numberLiteralRule.js';
import { PlainStringLiteralRule } from './plainStringLiteralRule.js';
import { QuotedStringLiteralRule } from './quotedStringLiteralRule.js';

/**
 * Turns the raw text of a table cell into a typed JSON value.
 *
 * The rule order below **is** the specification's value literal table, read top
 * to bottom: quotes must be consulted after the boolean, null, and number rules
 * so that `"123"` can override `123`. Changing this order changes the language.
 *
 * The default list ends with a rule that claims everything, so interpretation
 * always succeeds. A caller supplying its own list is responsible for that same
 * property, and gets told rather than guessed at when it does not hold.
 */
export class ValueLiteral {
  constructor(
    private readonly rules: readonly IValueLiteralRule[] = [
      new BooleanLiteralRule(),
      new NullLiteralRule(),
      new NumberLiteralRule(),
      new QuotedStringLiteralRule(),
      new PlainStringLiteralRule(),
    ],
  ) {}

  interpret(text: string): jsonValue {
    for (const rule of this.rules) {
      const interpretation = rule.interpret(text);

      if (interpretation.matched) {
        return interpretation.value;
      }
    }

    throw new Error(`No literal rule claimed the value ${JSON.stringify(text)}.`);
  }
}
