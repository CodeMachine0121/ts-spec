import { describe, expect, it } from 'vitest';
import { RequestUrl } from '@/domain/entity/requestUrl';

describe('request url', () => {
  it('joins a base url and a path', () => {
    expect(new RequestUrl('http://localhost:3000').build('/api/users', [])).toBe(
      'http://localhost:3000/api/users',
    );
  });

  it('does not double the slash when both sides bring one', () => {
    expect(new RequestUrl('http://localhost:3000/').build('/api/users', [])).toBe(
      'http://localhost:3000/api/users',
    );
  });

  it('keeps a sub-path in the base url as a prefix', () => {
    expect(new RequestUrl('https://api.example.com/v2').build('/users', [])).toBe(
      'https://api.example.com/v2/users',
    );
    expect(new RequestUrl('https://api.example.com/v2/').build('/users', [])).toBe(
      'https://api.example.com/v2/users',
    );
  });

  it('appends query parameters in the order they were written', () => {
    expect(
      new RequestUrl('http://localhost:3000').build('/api/users', [
        { name: 'status', value: 'active' },
        { name: 'page', value: '2' },
      ]),
    ).toBe('http://localhost:3000/api/users?status=active&page=2');
  });

  it('encodes query parameters so a value cannot rewrite the url', () => {
    expect(
      new RequestUrl('http://localhost:3000').build('/api/users', [
        { name: 'q', value: 'a b&c=d' },
      ]),
    ).toBe('http://localhost:3000/api/users?q=a+b%26c%3Dd');
  });

  it('leaves the url alone when there are no query parameters', () => {
    expect(new RequestUrl('http://localhost:3000').build('/api/users', [])).not.toContain('?');
  });
});
