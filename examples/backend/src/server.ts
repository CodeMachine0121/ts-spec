import { createServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import type { StudentPayload } from './types.ts';
import type { HttpResult } from './httpSupport.ts';
import { buildError, readJsonBody, sendJson } from './httpSupport.ts';
import { StudentRepository } from './studentRepository.ts';
import {
  createStudent,
  getStudent,
  listStudents,
  removeStudent,
  replaceStudent,
} from './studentRoutes.ts';
import {
  getAverage,
  getMedian,
  getPercentile95,
  getStandardDeviation,
} from './statisticsRoutes.ts';

/**
 * The whole server: a plain `node:http` listener with no framework and no dependencies,
 * so the example runs straight from source with `node src/server.ts`.
 */

const methodNotAllowed = (method: string, pathname: string): HttpResult =>
  buildError(405, 'methodNotAllowed', `${method} is not allowed on ${pathname}.`);

const readPayload = async (
  request: IncomingMessage,
  apply: (payload: StudentPayload) => HttpResult,
): Promise<HttpResult> => {
  const body = await readJsonBody(request);
  return body.ok ? apply(body.payload) : buildError(400, 'invalidRequestBody', body.message);
};

const routeRequest = async (
  request: IncomingMessage,
  repository: StudentRepository,
): Promise<HttpResult> => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  const segments = url.pathname.split('/').filter((segment) => segment !== '');
  const method = request.method ?? 'GET';
  const [resource, identifier] = segments;

  if (segments.length === 1 && resource === 'health') {
    return method === 'GET'
      ? { status: 200, body: { status: 'ok' } }
      : methodNotAllowed(method, url.pathname);
  }

  if (segments.length === 1 && resource === 'students') {
    if (method === 'GET') {
      return listStudents(repository);
    }

    if (method === 'POST') {
      return readPayload(request, (payload) => createStudent(repository, payload));
    }

    return methodNotAllowed(method, url.pathname);
  }

  if (segments.length === 2 && resource === 'students') {
    const id = Number(identifier);

    if (!Number.isInteger(id) || id <= 0) {
      return buildError(
        400,
        'invalidStudentId',
        `"${identifier ?? ''}" is not a valid student id; it must be a positive integer.`,
      );
    }

    if (method === 'GET') {
      return getStudent(repository, id);
    }

    if (method === 'PUT') {
      return readPayload(request, (payload) => replaceStudent(repository, id, payload));
    }

    if (method === 'DELETE') {
      return removeStudent(repository, id);
    }

    return methodNotAllowed(method, url.pathname);
  }

  if (segments.length === 2 && resource === 'statistics') {
    if (method !== 'GET') {
      return methodNotAllowed(method, url.pathname);
    }

    if (identifier === 'average') {
      return getAverage(repository);
    }

    if (identifier === 'standard-deviation') {
      return getStandardDeviation(repository);
    }

    if (identifier === 'median') {
      return getMedian(repository);
    }

    if (identifier === 'p95') {
      return getPercentile95(repository);
    }
  }

  return buildError(404, 'routeNotFound', `No route matches ${method} ${url.pathname}.`);
};

const repository = new StudentRepository();

const server = createServer((request, response) => {
  void (async (): Promise<void> => {
    try {
      sendJson(response, await routeRequest(request, repository));
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'The request could not be served.';
      sendJson(response, buildError(500, 'internalError', message));
    }
  })();
});

const port = Number(process.env.PORT ?? 3000);

server.listen(port, () => {
  console.log(`student grade api listening on http://localhost:${String(port)}`);
  console.log(`  seeded with ${String(repository.findAll().length)} students`);
});
