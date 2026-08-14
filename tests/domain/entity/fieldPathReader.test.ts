import { describe, expect, it } from 'vitest';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { type fieldPathReading } from '@/domain/vo/fieldPathReading';

const describeSegments = (reading: fieldPathReading): readonly string[] => {
  if (!reading.readable) {
    throw new Error(`expected a readable path, got: ${reading.reason}`);
  }
  return reading.segments.map((segment) => segment.description);
};

describe('field path reader', () => {
  it('reads a top-level name', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read('name'))).toEqual(['name']);
  });

  it('reads a nested name as separate steps', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read('profile.age'))).toEqual(['profile', 'age']);
  });

  it('reads an array index', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read('tags[0]'))).toEqual(['tags', '[0]']);
  });

  it('reads keys and indexes mixed to any depth', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read('data.items[2].name'))).toEqual([
      'data',
      'items',
      '[2]',
      'name',
    ]);
  });

  it('reads an index at the start, for a response whose root is an array', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read('[0].name'))).toEqual(['[0]', 'name']);
  });

  it('reads an empty path as the root itself', () => {
    const reader = new FieldPathReader();

    expect(describeSegments(reader.read(''))).toEqual([]);
    expect(describeSegments(reader.read('   '))).toEqual([]);
  });

  it('rejects an index that is not a non-negative whole number', () => {
    const reader = new FieldPathReader();

    expect(reader.read('items[-1]')).toEqual({
      readable: false,
      reason: expect.stringContaining('items[-1]') as string,
    });
    expect(reader.read('items[a]').readable).toBe(false);
    expect(reader.read('items[1.5]').readable).toBe(false);
    expect(reader.read('items[]').readable).toBe(false);
  });

  it('rejects an unterminated index', () => {
    const reader = new FieldPathReader();

    expect(reader.read('items[0').readable).toBe(false);
  });

  it('rejects an empty key', () => {
    const reader = new FieldPathReader();

    expect(reader.read('.name').readable).toBe(false);
    expect(reader.read('data..name').readable).toBe(false);
    expect(reader.read('data.').readable).toBe(false);
  });

  it('rejects a key butted against a preceding index', () => {
    const reader = new FieldPathReader();

    expect(reader.read('items[0]name').readable).toBe(false);
  });
});
