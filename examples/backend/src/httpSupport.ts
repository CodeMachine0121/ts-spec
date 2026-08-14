import type { IncomingMessage, ServerResponse } from 'node:http';
import { text } from 'node:stream/consumers';
import type { StudentPayload } from './types.ts';

/** Anything that can appear in a JSON response body. */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** What a route handler decides; the server does the actual writing. */
export type HttpResult = {
  status: number;
  body: JsonValue;
};

/** The outcome of reading a request body: either the payload, or why it could not be read. */
export type BodyReadResult = { ok: true; payload: StudentPayload } | { ok: false; message: string };

export const readJsonBody = async (request: IncomingMessage): Promise<BodyReadResult> => {
  const rawBody = (await text(request)).trim();

  if (rawBody === '') {
    return { ok: false, message: 'A JSON request body is required.' };
  }

  try {
    return { ok: true, payload: JSON.parse(rawBody) as StudentPayload };
  } catch {
    return { ok: false, message: 'The request body is not valid JSON.' };
  }
};

export const sendJson = (response: ServerResponse, result: HttpResult): void => {
  const serialised = JSON.stringify(result.body);

  response.writeHead(result.status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(Buffer.byteLength(serialised)),
  });
  response.end(serialised);
};

export const buildError = (status: number, error: string, message: string): HttpResult => ({
  status,
  body: { error, message },
});
