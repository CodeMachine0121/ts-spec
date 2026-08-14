import type { Student, StudentSeedRow } from '../types.ts';
import { studentSeedRows } from './studentSeed.ts';

/**
 * Turns the hardcoded seed rows into students.
 *
 * The parser is the only place that knows a seed row is not yet a student: it trims
 * the text fields and assigns the sequential ids, so nothing downstream has to care
 * where the data originally came from. A malformed row fails loudly at startup
 * rather than producing a student with a nonsense score.
 */
export const parseStudentSeed = (rows: StudentSeedRow[] = studentSeedRows): Student[] =>
  rows.map((row, index) => {
    const name = row.name.trim();
    const className = row.className.trim();

    if (name === '' || className === '') {
      throw new Error(`Seed row ${String(index + 1)} is missing a name or a class name.`);
    }

    if (!Number.isFinite(row.score) || row.score < 0 || row.score > 100) {
      throw new Error(
        `Seed row ${String(index + 1)} (${name}) has score ${String(row.score)}, which is outside 0-100.`,
      );
    }

    return { id: index + 1, name, className, score: row.score };
  });
