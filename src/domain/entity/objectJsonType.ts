import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises an object, counting neither an array nor null as one. */
export class ObjectJsonType implements IJsonType {
  readonly tokenName = '@isObject';
  readonly description = 'an object';

  matches(value: jsonValue): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
}
