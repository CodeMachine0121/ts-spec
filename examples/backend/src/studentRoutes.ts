import type { StudentPayload } from './types.ts';
import type { HttpResult } from './httpSupport.ts';
import { buildError } from './httpSupport.ts';
import type { StudentRepository } from './studentRepository.ts';
import { validateStudentPayload } from './validateStudentPayload.ts';

/** The CRUD half of the API: the basic record of every student in the class. */

const studentNotFound = (id: number): HttpResult =>
  buildError(404, 'studentNotFound', `No student exists with id ${String(id)}.`);

const validationFailed = (details: string[]): HttpResult => ({
  status: 400,
  body: {
    error: 'validationFailed',
    message: 'The student payload was rejected.',
    details,
  },
});

export const listStudents = (repository: StudentRepository): HttpResult => {
  const students = repository.findAll();
  return { status: 200, body: { students, count: students.length } };
};

export const getStudent = (repository: StudentRepository, id: number): HttpResult => {
  const student = repository.findById(id);
  return student === null ? studentNotFound(id) : { status: 200, body: student };
};

export const createStudent = (
  repository: StudentRepository,
  payload: StudentPayload,
): HttpResult => {
  const validation = validateStudentPayload(payload);

  if (!validation.valid) {
    return validationFailed(validation.details);
  }

  return { status: 201, body: repository.create(validation.student) };
};

export const replaceStudent = (
  repository: StudentRepository,
  id: number,
  payload: StudentPayload,
): HttpResult => {
  const validation = validateStudentPayload(payload);

  if (!validation.valid) {
    return validationFailed(validation.details);
  }

  const replaced = repository.replace(id, validation.student);
  return replaced === null ? studentNotFound(id) : { status: 200, body: replaced };
};

export const removeStudent = (repository: StudentRepository, id: number): HttpResult => {
  const removed = repository.remove(id);

  return removed === null
    ? studentNotFound(id)
    : { status: 200, body: { deleted: true, student: removed } };
};
