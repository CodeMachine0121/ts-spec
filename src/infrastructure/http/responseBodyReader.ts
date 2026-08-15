import { type jsonValue } from '../../domain/vo/jsonValue.js';
import { type responseBody } from '../../domain/vo/responseBody.js';

/**
 * Reads whatever text came back into something a scenario can assert against.
 *
 * An API that is misbehaving answers with an HTML error page or with nothing at
 * all, and neither is an exception here: both are ordinary readings, which is
 * what lets a status-code-only scenario pass against an error page.
 */
export class ResponseBodyReader {
  read(rawText: string): responseBody {
    if (rawText.trim() === '') {
      return { kind: 'empty' };
    }

    try {
      return { kind: 'json', value: JSON.parse(rawText) as jsonValue };
    } catch {
      return { kind: 'nonJson', rawText };
    }
  }
}
