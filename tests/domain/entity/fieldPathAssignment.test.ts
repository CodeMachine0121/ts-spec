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

const assembleFrom = (rows: readonly (readonly [string, jsonValue])[]): jsonValue => {
  const paths = rows.map(([text]) => pathFor(text));
  const firstPath = paths[0];
  if (firstPath === undefined) {
    throw new Error('at least one row is needed');
  }

  const root = firstPath.newRootContainer();
  rows.forEach(([, value], position) => {
    paths[position]?.assignInto(root, value);
  });
  return root;
};

describe('field path assignment', () => {
  it('assigns a top-level key', () => {
    expect(assembleFrom([['name', 'James']])).toEqual({ name: 'James' });
  });

  it('creates the intermediate objects a nested path implies', () => {
    expect(assembleFrom([['profile.contact.email', 'a@example.com']])).toEqual({
      profile: { contact: { email: 'a@example.com' } },
    });
  });

  it('creates an array when the path indexes one', () => {
    expect(
      assembleFrom([
        ['tags[0]', 'backend'],
        ['tags[1]', 'typescript'],
      ]),
    ).toEqual({ tags: ['backend', 'typescript'] });
  });

  it('creates objects inside an array', () => {
    expect(
      assembleFrom([
        ['items[0].name', 'first'],
        ['items[1].name', 'second'],
      ]),
    ).toEqual({ items: [{ name: 'first' }, { name: 'second' }] });
  });

  it('keeps siblings already assigned', () => {
    expect(
      assembleFrom([
        ['profile.age', 30],
        ['profile.city', 'Taipei'],
        ['name', 'James'],
      ]),
    ).toEqual({ name: 'James', profile: { age: 30, city: 'Taipei' } });
  });

  it('fills a skipped array position with null rather than a hole', () => {
    expect(assembleFrom([['tags[2]', 'third']])).toEqual({ tags: [null, null, 'third'] });
  });

  it('starts from an array when the path itself starts with an index', () => {
    expect(assembleFrom([['[0].name', 'first']])).toEqual([{ name: 'first' }]);
  });

  it('assigns every JSON type as given', () => {
    expect(
      assembleFrom([
        ['flag', true],
        ['nothing', null],
        ['count', 0],
        ['text', ''],
      ]),
    ).toEqual({ flag: true, nothing: null, count: 0, text: '' });
  });
});
