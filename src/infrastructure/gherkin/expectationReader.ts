import { AbsentExpectation } from '../../domain/entity/absentExpectation.js';
import { ArrayJsonType } from '../../domain/entity/arrayJsonType.js';
import { BooleanJsonType } from '../../domain/entity/booleanJsonType.js';
import { ContainsExpectation } from '../../domain/entity/containsExpectation.js';
import { ExistsExpectation } from '../../domain/entity/existsExpectation.js';
import { JsonEquality } from '../../domain/entity/jsonEquality.js';
import { LengthExpectation } from '../../domain/entity/lengthExpectation.js';
import { LiteralExpectation } from '../../domain/entity/literalExpectation.js';
import { NotEmptyExpectation } from '../../domain/entity/notEmptyExpectation.js';
import { NullJsonType } from '../../domain/entity/nullJsonType.js';
import { NumberJsonType } from '../../domain/entity/numberJsonType.js';
import { ObjectJsonType } from '../../domain/entity/objectJsonType.js';
import { StringJsonType } from '../../domain/entity/stringJsonType.js';
import { TypeExpectation } from '../../domain/entity/typeExpectation.js';
import { ValueLiteral } from '../../domain/entity/valueLiteral.js';
import { type IJsonType } from '../../domain/interface/iJsonType.js';
import { type expectationReading } from './expectationReading.js';

const lengthTokenPattern = /^@length\((\d+)\)$/;
const containsTokenPattern = /^@contains\(([\s\S]*)\)$/;

/**
 * Reads a written `value` cell into the expectation it names.
 *
 * This is selection, not decision: every token's meaning lives in its own
 * expectation class, and this only chooses between them. An unrecognised `@`
 * token is refused rather than compared as text, because a typo that quietly
 * passed would be worse than no assertion at all.
 */
export class ExpectationReader {
  constructor(
    private readonly valueLiteral: ValueLiteral = new ValueLiteral(),
    private readonly equality: JsonEquality = new JsonEquality(),
    private readonly jsonTypes: readonly IJsonType[] = [
      new StringJsonType(),
      new NumberJsonType(),
      new BooleanJsonType(),
      new ArrayJsonType(),
      new ObjectJsonType(),
      new NullJsonType(),
    ],
  ) {}

  read(text: string): expectationReading {
    const written = text.trim();

    if (!written.startsWith('@')) {
      return {
        read: true,
        expectation: new LiteralExpectation(this.valueLiteral.interpret(text), this.equality),
      };
    }

    if (written === '@exists') {
      return { read: true, expectation: new ExistsExpectation() };
    }

    if (written === '@absent') {
      return { read: true, expectation: new AbsentExpectation() };
    }

    if (written === '@notEmpty') {
      return { read: true, expectation: new NotEmptyExpectation() };
    }

    const jsonType = this.jsonTypes.find((candidate) => candidate.tokenName === written);

    if (jsonType !== undefined) {
      return { read: true, expectation: new TypeExpectation(jsonType) };
    }

    const lengthMatch = lengthTokenPattern.exec(written);

    if (lengthMatch !== null) {
      return {
        read: true,
        expectation: new LengthExpectation(Number(lengthMatch[1] ?? '0')),
      };
    }

    const containsMatch = containsTokenPattern.exec(written);

    if (containsMatch !== null) {
      return {
        read: true,
        expectation: new ContainsExpectation(
          this.valueLiteral.interpret(containsMatch[1] ?? ''),
          this.equality,
        ),
      };
    }

    return {
      read: false,
      reason: `"${written}" is not a built-in assertion token. The tokens are @exists, @absent, @notEmpty, @isString, @isNumber, @isBoolean, @isArray, @isObject, @isNull, @length(n), and @contains(value).`,
    };
  }
}
