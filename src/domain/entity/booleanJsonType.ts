import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises a boolean. */
export class BooleanJsonType implements IJsonType {
  readonly tokenName = '@isBoolean';
  readonly description = 'a boolean';

  matches(value: jsonValue): boolean {
    return typeof value === 'boolean';
  }
}
