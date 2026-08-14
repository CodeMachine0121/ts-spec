import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises a string. */
export class StringJsonType implements IJsonType {
  readonly tokenName = '@isString';
  readonly description = 'a string';

  matches(value: jsonValue): boolean {
    return typeof value === 'string';
  }
}
