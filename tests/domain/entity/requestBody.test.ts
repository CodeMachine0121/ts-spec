import { describe, expect, it } from 'vitest';
import { FieldPath } from '@/domain/entity/fieldPath';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { RequestBody } from '@/domain/entity/requestBody';
import { ValueLiteral } from '@/domain/entity/valueLiteral';
import { type requestBodyRow } from '@/domain/vo/requestBodyRow';

const rowFor = (pathText: string, valueText: string): requestBodyRow => {
  const reading = new FieldPathReader().read(pathText);
  if (!reading.readable) {
    throw new Error(reading.reason);
  }
  return {
    fieldPath: new FieldPath(pathText, reading.segments),
    value: new ValueLiteral().interpret(valueText),
  };
};

describe('request body', () => {
  it('assembles a flat body from its rows', () => {
    const body = new RequestBody([rowFor('name', 'James'), rowFor('email', 'a@example.com')]);

    expect(body.assemble()).toEqual({ name: 'James', email: 'a@example.com' });
  });

  it('gives each value the type its text implies', () => {
    const body = new RequestBody([
      rowFor('age', '30'),
      rowFor('active', 'true'),
      rowFor('nickname', 'null'),
      rowFor('code', '"007"'),
      rowFor('note', ''),
    ]);

    expect(body.assemble()).toEqual({
      age: 30,
      active: true,
      nickname: null,
      code: '007',
      note: '',
    });
  });

  it('assembles the nesting the paths describe', () => {
    const body = new RequestBody([
      rowFor('name', 'James'),
      rowFor('profile.age', '30'),
      rowFor('profile.tags[0]', 'backend'),
      rowFor('profile.tags[1]', 'typescript'),
    ]);

    expect(body.assemble()).toEqual({
      name: 'James',
      profile: { age: 30, tags: ['backend', 'typescript'] },
    });
  });

  it('has nothing to send when it has no rows', () => {
    expect(new RequestBody([]).hasContent).toBe(false);
    expect(new RequestBody([rowFor('name', 'James')]).hasContent).toBe(true);
  });
});
