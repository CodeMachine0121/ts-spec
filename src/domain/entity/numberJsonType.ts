import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises a number, excluding NaN, which JSON cannot express anyway. */
export class NumberJsonType implements IJsonType {
  readonly tokenName = '@isNumber';
  readonly description = 'a number';

  matches(value: jsonValue): boolean {
    return typeof value === 'number' && !Number.isNaN(value);
  }
}
