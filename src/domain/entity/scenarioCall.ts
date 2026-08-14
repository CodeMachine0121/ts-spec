import { type apiRequest } from '../vo/apiRequest.js';
import { type httpMethod } from '../vo/httpMethod.js';
import { type namedParameter } from '../vo/namedParameter.js';
import { type RequestBody } from './requestBody.js';
import { type RequestHeaders } from './requestHeaders.js';
import { type RequestUrl } from './requestUrl.js';

const jsonContentType = { 'Content-Type': 'application/json' };

/**
 * The call a scenario makes, as far as the specification describes it.
 *
 * The path arrives already substituted: path parameters are written in the
 * feature file, so nothing about the address waits on run time and this cannot
 * fail. The base url and the run headers are the only things supplied later.
 *
 * Run headers are applied last so that one can override the content type, which
 * is the seam for an API expecting a vendor json type.
 */
export class ScenarioCall {
  constructor(
    private readonly method: httpMethod,
    private readonly path: string,
    private readonly queryParameters: readonly namedParameter[],
    private readonly requestBody: RequestBody,
  ) {}

  buildApiRequest(requestUrl: RequestUrl, headers: RequestHeaders): apiRequest {
    const carriesBody = this.requestBody.hasContent;

    return {
      method: this.method,
      url: requestUrl.build(this.path, this.queryParameters),
      headers: {
        ...(carriesBody ? jsonContentType : {}),
        ...headers.forSending(),
      },
      body: carriesBody ? this.requestBody.assemble() : null,
    };
  }
}
