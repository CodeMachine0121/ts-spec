import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises an array. */
export class ArrayJsonType implements IJsonType {
  readonly tokenName = '@isArray';
  readonly description = 'an array';

  matches(value: jsonValue): boolean {
    return Array.isArray(value);
  }
}
