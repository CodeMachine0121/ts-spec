import { describe, expect, it } from 'vitest';
import { FieldPath } from '@/domain/entity/fieldPath';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { type jsonValue } from '@/domain/vo/jsonValue';

const pathFor = (text: string): FieldPath => {
  const reading = new FieldPathReader().read(text);
  if (!reading.readable) {
    throw new Error(reading.reason);
  }
  return new FieldPath(text, reading.segments);
};

const body: jsonValue = {
  name: 'James',
  profile: { age: 30, nickname: null },
  tags: ['backend', 'typescript'],
  items: [{ name: 'first' }, { name: 'second' }],
  count: 2,
};

describe('field path', () => {
  it('resolves a top-level key', () => {
    expect(pathFor('name').resolve(body)).toEqual({ found: true, value: 'James' });
  });

  it('resolves a nested key', () => {
    expect(pathFor('profile.age').resolve(body)).toEqual({ found: true, value: 30 });
  });

  it('resolves an array element', () => {
    expect(pathFor('tags[1]').resolve(body)).toEqual({ found: true, value: 'typescript' });
  });

  it('resolves through an array into an object', () => {
    expect(pathFor('items[1].name').resolve(body)).toEqual({ found: true, value: 'second' });
  });

  it('resolves the whole body when the path is empty', () => {
    expect(pathFor('').resolve(body)).toEqual({ found: true, value: body });
    expect(pathFor('').resolve([1, 2])).toEqual({ found: true, value: [1, 2] });
  });

  it('treats a stored null as found, not as missing', () => {
    expect(pathFor('profile.nickname').resolve(body)).toEqual({ found: true, value: null });
  });

  it('reports a missing key as not found', () => {
    expect(pathFor('missing').resolve(body)).toEqual({ found: false });
    expect(pathFor('profile.missing').resolve(body)).toEqual({ found: false });
  });

  it('reports an index beyond the end as not found', () => {
    expect(pathFor('tags[5]').resolve(body)).toEqual({ found: false });
  });

  it('reports stepping past a scalar as not found rather than failing', () => {
    expect(pathFor('count.deeper').resolve(body)).toEqual({ found: false });
    expect(pathFor('name[0]').resolve(body)).toEqual({ found: false });
  });

  it('reports stepping through a null as not found', () => {
    expect(pathFor('profile.nickname.deeper').resolve(body)).toEqual({ found: false });
  });

  it('does not confuse a key with an index', () => {
    expect(pathFor('tags.name').resolve(body)).toEqual({ found: false });
    expect(pathFor('profile[0]').resolve(body)).toEqual({ found: false });
  });

  it('keeps the written text for messages shown to the user', () => {
    expect(pathFor('data.items[2].name').text).toBe('data.items[2].name');
  });
});
