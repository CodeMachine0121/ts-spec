import { type IApiRequestProxy } from '../../domain/interface/iApiRequestProxy.js';
import { type apiCallOutcome } from '../../domain/vo/apiCallOutcome.js';
import { type apiRequest } from '../../domain/vo/apiRequest.js';
import { ResponseBodyReader } from './responseBodyReader.js';
import { type systemError } from './systemError.js';

/** The error names a runtime uses when a request was cut short by its deadline. */
const timeoutErrorNames = ['TimeoutError', 'AbortError'];

/**
 * Performs one call with the platform's own fetch.
 *
 * A call that never completed comes back as an outcome rather than an exception:
 * one unreachable endpoint should fail its own scenario and leave the rest of the
 * run to carry on, and an outcome makes that the default instead of something
 * every caller has to remember to catch.
 */
export class ApiRequestProxy implements IApiRequestProxy {
  constructor(private readonly responseBodyReader: ResponseBodyReader = new ResponseBodyReader()) {}

  async send(request: apiRequest, timeoutMilliseconds: number): Promise<apiCallOutcome> {
    const startedAtMilliseconds = Date.now();

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        signal: AbortSignal.timeout(timeoutMilliseconds),
        ...(request.body === null ? {} : { body: JSON.stringify(request.body) }),
      });

      return {
        kind: 'responded',
        response: {
          statusCode: response.status,
          body: this.responseBodyReader.read(await response.text()),
          durationMilliseconds: Date.now() - startedAtMilliseconds,
        },
      };
    } catch (reason) {
      if (reason instanceof Error && timeoutErrorNames.includes(reason.name)) {
        return { kind: 'timedOut', url: request.url, timeoutMilliseconds };
      }

      return {
        kind: 'connectionFailed',
        url: request.url,
        cause: reason instanceof Error ? this.causeOf(reason) : 'the request could not be made',
      };
    }
  }

  /**
   * The real reason, not the wrapper. A platform fetch reports "fetch failed"
   * and hides `ECONNREFUSED` one level down, which is the half the reader needs.
   */
  causeOf(error: Error): string {
    const nested = error.cause;

    if (!(nested instanceof Error)) {
      return error.message;
    }

    const detail = nested.message === '' ? ((nested as systemError).code ?? '') : nested.message;

    return detail === '' ? error.message : `${error.message}: ${detail}`;
  }
}
