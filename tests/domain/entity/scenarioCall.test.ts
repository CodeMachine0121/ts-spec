import { describe, expect, it } from 'vitest';
import { FieldPath } from '@/domain/entity/fieldPath';
import { FieldPathReader } from '@/domain/entity/fieldPathReader';
import { RequestBody } from '@/domain/entity/requestBody';
import { RequestHeaders } from '@/domain/entity/requestHeaders';
import { RequestUrl } from '@/domain/entity/requestUrl';
import { ScenarioCall } from '@/domain/entity/scenarioCall';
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

const requestUrl = new RequestUrl('http://localhost:3000');
const noHeaders = new RequestHeaders([]);

describe('scenario call', () => {
  it('builds a get with no body at all', () => {
    const call = new ScenarioCall('GET', '/api/users', [], new RequestBody([]));

    expect(call.buildApiRequest(requestUrl, noHeaders)).toEqual({
      method: 'GET',
      url: 'http://localhost:3000/api/users',
      headers: {},
      body: null,
    });
  });

  it('sends a body and declares it as json', () => {
    const call = new ScenarioCall(
      'POST',
      '/api/users',
      [],
      new RequestBody([rowFor('name', 'James')]),
    );

    expect(call.buildApiRequest(requestUrl, noHeaders)).toEqual({
      method: 'POST',
      url: 'http://localhost:3000/api/users',
      headers: { 'Content-Type': 'application/json' },
      body: { name: 'James' },
    });
  });

  it('carries the query parameters into the url', () => {
    const call = new ScenarioCall(
      'GET',
      '/api/users',
      [{ name: 'status', value: 'active' }],
      new RequestBody([]),
    );

    expect(call.buildApiRequest(requestUrl, noHeaders).url).toBe(
      'http://localhost:3000/api/users?status=active',
    );
  });

  it('applies the run headers to every call', () => {
    const call = new ScenarioCall('GET', '/api/users', [], new RequestBody([]));
    const headers = new RequestHeaders([{ name: 'Authorization', value: 'Bearer t' }]);

    expect(call.buildApiRequest(requestUrl, headers).headers).toEqual({
      Authorization: 'Bearer t',
    });
  });

  it('lets a run header override the content type it would have set', () => {
    const call = new ScenarioCall(
      'POST',
      '/api/users',
      [],
      new RequestBody([rowFor('name', 'James')]),
    );
    const headers = new RequestHeaders([
      { name: 'Content-Type', value: 'application/vnd.api+json' },
    ]);

    expect(call.buildApiRequest(requestUrl, headers).headers).toEqual({
      'Content-Type': 'application/vnd.api+json',
    });
  });
});
