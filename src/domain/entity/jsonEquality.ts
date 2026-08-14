import { type jsonValue } from '../vo/jsonValue.js';

/**
 * Structural comparison of two JSON values.
 *
 * Comparison is strict about type — `1` and `"1"` are different — because the
 * point of writing an expected value is to pin down what the API returns, and a
 * string where a number was promised is exactly the kind of drift worth failing
 * on. Objects compare by their entries, so the order keys were written in is
 * irrelevant.
 */
export class JsonEquality {
  areEqual(left: jsonValue, right: jsonValue): boolean {
    if (Array.isArray(left) || Array.isArray(right)) {
      if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
        return false;
      }

      return left.every((element, position) => this.areEqual(element, right[position] ?? null));
    }

    if (left === null || right === null) {
      return left === right;
    }

    if (typeof left === 'object' || typeof right === 'object') {
      if (typeof left !== 'object' || typeof right !== 'object') {
        return false;
      }

      const leftKeys = Object.keys(left);

      if (leftKeys.length !== Object.keys(right).length) {
        return false;
      }

      return leftKeys.every((key) => {
        const rightValue = right[key];
        return rightValue !== undefined && this.areEqual(left[key] ?? null, rightValue);
      });
    }

    return left === right;
  }
}
