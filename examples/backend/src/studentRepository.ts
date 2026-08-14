import type { Student, ValidatedStudent } from './types.ts';
import { parseStudentSeed } from './seed/studentSeedParser.ts';

/**
 * Holds the class in memory. Nothing is persisted: the parsed seed is the starting
 * state, and every change lives only as long as the process does. Restarting the
 * server therefore restores the ten seeded students, which keeps repeated spec runs
 * reproducible.
 */
export class StudentRepository {
  students: Student[];
  nextId: number;

  constructor(students: Student[] = parseStudentSeed()) {
    this.students = [...students];
    this.nextId = this.students.reduce((highest, student) => Math.max(highest, student.id), 0) + 1;
  }

  findAll(): Student[] {
    return [...this.students];
  }

  findById(id: number): Student | null {
    return this.students.find((student) => student.id === id) ?? null;
  }

  create(candidate: ValidatedStudent): Student {
    const created: Student = { id: this.nextId, ...candidate };
    this.nextId += 1;
    this.students.push(created);
    return created;
  }

  replace(id: number, candidate: ValidatedStudent): Student | null {
    const index = this.students.findIndex((student) => student.id === id);

    if (index === -1) {
      return null;
    }

    const replaced: Student = { id, ...candidate };
    this.students[index] = replaced;
    return replaced;
  }

  remove(id: number): Student | null {
    const index = this.students.findIndex((student) => student.id === id);

    if (index === -1) {
      return null;
    }

    const [removed] = this.students.splice(index, 1);
    return removed ?? null;
  }

  collectScores(): number[] {
    return this.students.map((student) => student.score);
  }
}
