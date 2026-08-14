import { type namedParameter } from '../vo/namedParameter.js';

/**
 * Assembles the address a request is sent to.
 *
 * The base url is a deployment detail supplied at the command line while the
 * path belongs to the specification, so joining them is this class's whole
 * concern — including not producing the double slash that appears the moment
 * both sides are written with one.
 */
export class RequestUrl {
  constructor(private readonly baseUrl: string) {}

  build(path: string, queryParameters: readonly namedParameter[]): string {
    const trimmedBaseUrl = this.baseUrl.replace(/\/+$/, '');
    const separatedPath = path.startsWith('/') ? path : `/${path}`;
    const address = `${trimmedBaseUrl}${separatedPath}`;

    if (queryParameters.length === 0) {
      return address;
    }

    const queryString = new URLSearchParams(
      queryParameters.map((parameter): [string, string] => [parameter.name, parameter.value]),
    ).toString();

    return `${address}?${queryString}`;
  }
}
