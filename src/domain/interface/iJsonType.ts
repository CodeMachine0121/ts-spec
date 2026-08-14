import { type jsonValue } from '../vo/jsonValue.js';

/**
 * One of the types a JSON value can have.
 *
 * Each type is its own implementation so that asserting a type never becomes a
 * branch over type names: a new type to recognise is a new class.
 */
export interface IJsonType {
  /** The assertion token that selects this type, such as `@isString`. */
  readonly tokenName: string;

  /** How the type reads inside a sentence, such as `a string`. */
  readonly description: string;

  matches(value: jsonValue): boolean;
}
