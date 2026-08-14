/**
 * Every shape the student grade API works with.
 *
 * A student carries exactly one score, because the statistics endpoints describe
 * the class as a single distribution of scores.
 */

/** A student after the seed rows have been parsed and validated. */
export type Student = {
  id: number;
  name: string;
  className: string;
  score: number;
};

/** One hardcoded row in the seed file, before parsing. */
export type StudentSeedRow = {
  name: string;
  className: string;
  score: number;
};

/** The fields a client may send when creating or replacing a student. */
export type StudentPayload = {
  name?: string;
  className?: string;
  score?: number;
};

/** A student whose payload has been validated; `id` is assigned by the repository. */
export type ValidatedStudent = Omit<Student, 'id'>;

/** The outcome of validating a payload: either the student, or the reasons it was rejected. */
export type ValidationResult =
  { valid: true; student: ValidatedStudent } | { valid: false; details: string[] };

/** The body returned by every statistics endpoint. */
export type StatisticResult = {
  metric: string;
  value: number | null;
  method: string;
  sampleSize: number;
};
