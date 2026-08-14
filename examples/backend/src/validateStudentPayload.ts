import type { StudentPayload, ValidationResult } from './types.ts';

/**
 * Checks a create/replace payload. Both `POST /students` and `PUT /students/:id` send a
 * complete student, so every field is required and the same rules apply to both.
 * Every problem is reported at once, so a client never has to fix one field at a time.
 */
export const validateStudentPayload = (payload: StudentPayload): ValidationResult => {
  const details: string[] = [];
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const className = typeof payload.className === 'string' ? payload.className.trim() : '';
  const score =
    typeof payload.score === 'number' && Number.isFinite(payload.score) ? payload.score : null;

  if (name === '') {
    details.push('name is required and must be a non-empty string');
  }

  if (className === '') {
    details.push('className is required and must be a non-empty string');
  }

  if (score === null) {
    details.push('score is required and must be a number');
  } else if (score < 0 || score > 100) {
    details.push('score must be between 0 and 100');
  }

  if (score === null || details.length > 0) {
    return { valid: false, details };
  }

  return { valid: true, student: { name, className, score } };
};
