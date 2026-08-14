import { describe, expect, it } from 'vitest';
import { RequestHeaders } from '@/domain/entity/requestHeaders';

describe('request headers', () => {
  it('applies every header it was given', () => {
    const headers = new RequestHeaders([
      { name: 'Authorization', value: 'Bearer secret-token' },
      { name: 'X-Tenant-Id', value: 'acme' },
    ]);

    expect(headers.forSending()).toEqual({
      Authorization: 'Bearer secret-token',
      'X-Tenant-Id': 'acme',
    });
  });

  it('sends the real value, since the request has to work', () => {
    const headers = new RequestHeaders([{ name: 'Authorization', value: 'Bearer secret-token' }]);

    expect(headers.forSending().Authorization).toBe('Bearer secret-token');
  });

  it('masks a credential for reporting, because ci logs are public', () => {
    const headers = new RequestHeaders([
      { name: 'Authorization', value: 'Bearer secret-token' },
      { name: 'X-Tenant-Id', value: 'acme' },
    ]);

    expect(headers.forReporting()).toEqual({
      Authorization: '***',
      'X-Tenant-Id': 'acme',
    });
  });

  it('recognises a credential whatever case it was written in', () => {
    const headers = new RequestHeaders([
      { name: 'authorization', value: 'a' },
      { name: 'COOKIE', value: 'b' },
    ]);

    expect(headers.forReporting()).toEqual({ authorization: '***', COOKIE: '***' });
  });

  it('recognises a credential named as part of a longer header', () => {
    const headers = new RequestHeaders([
      { name: 'X-Api-Key', value: 'a' },
      { name: 'X-Auth-Token', value: 'b' },
      { name: 'X-Client-Secret', value: 'c' },
    ]);

    expect(headers.forReporting()).toEqual({
      'X-Api-Key': '***',
      'X-Auth-Token': '***',
      'X-Client-Secret': '***',
    });
  });

  it('leaves an ordinary header readable, which is why the run is debuggable', () => {
    const headers = new RequestHeaders([{ name: 'Content-Type', value: 'application/json' }]);

    expect(headers.forReporting()).toEqual({ 'Content-Type': 'application/json' });
  });

  it('has nothing to apply when none were given', () => {
    expect(new RequestHeaders([]).forSending()).toEqual({});
  });
});
