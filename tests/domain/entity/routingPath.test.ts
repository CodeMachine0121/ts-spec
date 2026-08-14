import { describe, expect, it } from 'vitest';
import { RoutingPath } from '@/domain/entity/routingPath';
import { type pathSubstitution } from '@/domain/vo/pathSubstitution';

const substitutedPathOf = (substitution: pathSubstitution): string => {
  if (!substitution.substituted) {
    throw new Error(`expected substitution to succeed: ${substitution.reason}`);
  }
  return substitution.path;
};

const reasonOf = (substitution: pathSubstitution): string => {
  if (substitution.substituted) {
    throw new Error('expected substitution to fail');
  }
  return substitution.reason;
};

describe('routing path', () => {
  it('passes a path without placeholders straight through', () => {
    expect(substitutedPathOf(new RoutingPath('/api/users').substitute([]))).toBe('/api/users');
  });

  it('substitutes a placeholder with its value', () => {
    expect(
      substitutedPathOf(
        new RoutingPath('/api/users/{userId}').substitute([{ name: 'userId', value: '42' }]),
      ),
    ).toBe('/api/users/42');
  });

  it('substitutes every placeholder in a path', () => {
    expect(
      substitutedPathOf(
        new RoutingPath('/api/users/{userId}/orders/{orderId}').substitute([
          { name: 'userId', value: '42' },
          { name: 'orderId', value: '7' },
        ]),
      ),
    ).toBe('/api/users/42/orders/7');
  });

  it('encodes a value so it cannot introduce another path segment', () => {
    expect(
      substitutedPathOf(
        new RoutingPath('/api/users/{userId}').substitute([{ name: 'userId', value: 'a/b c' }]),
      ),
    ).toBe('/api/users/a%2Fb%20c');
  });

  it('refuses a placeholder that was never given a value', () => {
    const reason = reasonOf(new RoutingPath('/api/users/{userId}').substitute([]));

    expect(reason).toMatch(/userId/);
    expect(reason).toMatch(/no value/i);
  });

  it('refuses a parameter that matches no placeholder, which is usually a typo', () => {
    const reason = reasonOf(
      new RoutingPath('/api/users/{userId}').substitute([
        { name: 'userId', value: '42' },
        { name: 'userld', value: '42' },
      ]),
    );

    expect(reason).toMatch(/userld/);
    expect(reason).toMatch(/does not appear/i);
  });

  it('refuses a parameter when the path has no placeholders at all', () => {
    expect(
      new RoutingPath('/api/users').substitute([{ name: 'userId', value: '42' }]).substituted,
    ).toBe(false);
  });
});
