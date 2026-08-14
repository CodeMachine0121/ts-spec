import { type namedParameter } from '../vo/namedParameter.js';

/** What a masked credential reads as everywhere it is shown. */
const maskedValue = '***';

/**
 * Fragments that mark a header as carrying a credential. Matched as substrings
 * so that `X-Api-Key` and `X-Auth-Token` are caught alongside the plain names.
 */
const credentialNameFragments = ['authorization', 'cookie', 'token', 'secret', 'api-key'];

/**
 * The headers applied to every request in a run.
 *
 * Two readings of the same headers: the real one goes on the wire, and the
 * masked one is the only version that ever reaches a report. Masking here rather
 * than in each reporter is what makes a leak structurally impossible instead of
 * a rule two reporters have to remember.
 */
export class RequestHeaders {
  constructor(private readonly headers: readonly namedParameter[]) {}

  forSending(): Record<string, string> {
    return Object.fromEntries(this.headers.map((header) => [header.name, header.value]));
  }

  forReporting(): Record<string, string> {
    return Object.fromEntries(
      this.headers.map((header) => [
        header.name,
        this.carriesCredential(header.name) ? maskedValue : header.value,
      ]),
    );
  }

  carriesCredential(headerName: string): boolean {
    const comparableName = headerName.toLowerCase();

    return credentialNameFragments.some((fragment) => comparableName.includes(fragment));
  }
}
