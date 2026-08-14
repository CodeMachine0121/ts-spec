import { type IJsonType } from '../interface/iJsonType.js';
import { type jsonValue } from '../vo/jsonValue.js';

/** Recognises null. */
export class NullJsonType implements IJsonType {
  readonly tokenName = '@isNull';
  readonly description = 'null';

  matches(value: jsonValue): boolean {
    return value === null;
  }
}
