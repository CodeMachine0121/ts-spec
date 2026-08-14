import { describe, expect, it } from 'vitest';
import { FieldAssertion } from '@/domain/entity/fieldAssertion';
import { FieldPath } from '@/domain/entity/fieldPath';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { JsonEquality } from '@/domain/entity/jsonEquality';
import { LiteralExpectation } from '@/domain/entity/literalExpectation';
import { RequestBody } from '@/domain/entity/requestBody';
import { Scenario } from '@/domain/entity/scenario';
import { ScenarioCall } from '@/domain/entity/scenarioCall';
import { StatusCodeAssertion } from '@/domain/entity/statusCodeAssertion';
import { type apiCallOutcome } from '@/domain/vo/apiCallOutcome';
import { type jsonValue } from '@/domain/vo/jsonValue';
import { type responseBody } from '@/domain/vo/responseBody';

const fieldAssertionOn = (pathText: string, expectedValue: jsonValue): FieldAssertion => {
  const reading = new FieldPathReader().read(pathText);
  if (!reading.readable) {
    throw new Error(reading.reason);
  }
  return new FieldAssertion(
    new FieldPath(pathText, reading.segments),
    new LiteralExpectation(expectedValue, new JsonEquality()),
  );
};

const callFor = (): ScenarioCall => new ScenarioCall('GET', '/api/users', [], new RequestBody([]));

const responded = (statusCode: number, body: responseBody): apiCallOutcome => ({
  kind: 'responded',
  response: { statusCode, body, durationMilliseconds: 12 },
});

const jsonBody = (value: jsonValue): responseBody => ({ kind: 'json', value });

describe('scenario', () => {
  it('verifies the status code and every field that was declared', () => {
    const scenario = new Scenario('list users', 3, callFor(), new StatusCodeAssertion(200), [
      fieldAssertionOn('data.name', 'James'),
    ]);

    const results = scenario.verify(responded(200, jsonBody({ data: { name: 'James' } })));

    expect(results).toHaveLength(2);
    expect(results.every((result) => result.passed)).toBe(true);
  });

  it('ignores response fields nobody asked about', () => {
    const scenario = new Scenario('list users', 3, callFor(), new StatusCodeAssertion(200), [
      fieldAssertionOn('data.name', 'James'),
    ]);

    const results = scenario.verify(
      responded(200, jsonBody({ data: { name: 'James', unexpected: 'extra' }, more: [1] })),
    );

    expect(results.every((result) => result.passed)).toBe(true);
  });

  it('runs every assertion even after one has failed', () => {
    const scenario = new Scenario('list users', 3, callFor(), new StatusCodeAssertion(200), [
      fieldAssertionOn('data.name', 'James'),
      fieldAssertionOn('data.email', 'a@example.com'),
    ]);

    const results = scenario.verify(
      responded(500, jsonBody({ data: { name: 'Jane', email: 'a@example.com' } })),
    );

    expect(results).toHaveLength(3);
    expect(results.map((result) => result.passed)).toEqual([false, false, true]);
  });

  it('passes on a status code alone when the body is not json', () => {
    const scenario = new Scenario(
      'gateway is down',
      3,
      callFor(),
      new StatusCodeAssertion(502),
      [],
    );

    const results = scenario.verify(
      responded(502, { kind: 'nonJson', rawText: '<html>502</html>' }),
    );

    expect(results).toHaveLength(1);
    expect(results[0]?.passed).toBe(true);
  });

  it('passes on a status code alone when there is no body', () => {
    const scenario = new Scenario('delete a user', 3, callFor(), new StatusCodeAssertion(204), []);

    expect(scenario.verify(responded(204, { kind: 'empty' }))[0]?.passed).toBe(true);
  });

  it('fails with one result naming the timeout when the call times out', () => {
    const scenario = new Scenario('list users', 3, callFor(), new StatusCodeAssertion(200), [
      fieldAssertionOn('data.name', 'James'),
    ]);

    const results = scenario.verify({
      kind: 'timedOut',
      url: 'http://localhost:3000/api/users',
      timeoutMilliseconds: 30000,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.passed).toBe(false);
    expect(results[0]?.failureReason).toMatch(/30000/);
    expect(results[0]?.failureReason).toContain('http://localhost:3000/api/users');
  });

  it('fails with one result naming the cause when the connection fails', () => {
    const scenario = new Scenario('list users', 3, callFor(), null, [
      fieldAssertionOn('data.name', 'James'),
    ]);

    const results = scenario.verify({
      kind: 'connectionFailed',
      url: 'http://localhost:3000/api/users',
      cause: 'ECONNREFUSED',
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.failureReason).toContain('ECONNREFUSED');
  });

  it('verifies only the fields when no status code was declared', () => {
    const scenario = new Scenario('list users', 3, callFor(), null, [
      fieldAssertionOn('data.name', 'James'),
    ]);

    expect(scenario.verify(responded(200, jsonBody({ data: { name: 'James' } })))).toHaveLength(1);
  });
});
