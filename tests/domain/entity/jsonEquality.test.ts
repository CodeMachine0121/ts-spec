import { describe, expect, it } from 'vitest';
import { JsonEquality } from '@/domain/entity/jsonEquality';

describe('json equality', () => {
  it('compares scalars by value', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual('James', 'James')).toBe(true);
    expect(equality.areEqual(1, 1)).toBe(true);
    expect(equality.areEqual(true, true)).toBe(true);
    expect(equality.areEqual(null, null)).toBe(true);
    expect(equality.areEqual('James', 'Jane')).toBe(false);
  });

  it('treats a number and its text as different, which is the whole point', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual(1, '1')).toBe(false);
    expect(equality.areEqual(true, 'true')).toBe(false);
    expect(equality.areEqual(null, 'null')).toBe(false);
    expect(equality.areEqual(0, false)).toBe(false);
  });

  it('compares arrays element by element, in order', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual([1, 2], [1, 2])).toBe(true);
    expect(equality.areEqual([1, 2], [2, 1])).toBe(false);
    expect(equality.areEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(equality.areEqual([], [])).toBe(true);
  });

  it('compares objects by their entries, whatever order they were written in', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(equality.areEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(equality.areEqual({ a: 1 }, { a: 2 })).toBe(false);
  });

  it('compares nested structures all the way down', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual({ items: [{ name: 'first' }] }, { items: [{ name: 'first' }] })).toBe(
      true,
    );
    expect(equality.areEqual({ items: [{ name: 'first' }] }, { items: [{ name: 'second' }] })).toBe(
      false,
    );
  });

  it('does not confuse a container with a scalar', () => {
    const equality = new JsonEquality();

    expect(equality.areEqual([], {})).toBe(false);
    expect(equality.areEqual({}, null)).toBe(false);
    expect(equality.areEqual([], null)).toBe(false);
    expect(equality.areEqual([1], 1)).toBe(false);
  });
});
