import type { StudentSeedRow } from '../types.ts';

/**
 * The whole dataset of this example, hardcoded on purpose: the API has no database,
 * so these ten rows are the entire class. They are read once at startup by
 * `parseStudentSeed` and then held in memory.
 *
 * The scores are chosen so the statistics endpoints return values that are easy to
 * check by hand:
 *   average = 79   median = 79.5   populationStandardDeviation = 11.24   p95 = 94.2
 */
export const studentSeedRows: StudentSeedRow[] = [
  { name: 'Amelia Chen', className: 'Year 3 Class A', score: 92 },
  { name: 'Brian Ho', className: 'Year 3 Class A', score: 74 },
  { name: 'Chloe Lin', className: 'Year 3 Class A', score: 85 },
  { name: 'Daniel Wu', className: 'Year 3 Class A', score: 58 },
  { name: 'Emma Tsai', className: 'Year 3 Class A', score: 96 },
  { name: 'Felix Kuo', className: 'Year 3 Class A', score: 66 },
  { name: 'Grace Yang', className: 'Year 3 Class A', score: 81 },
  { name: 'Henry Chang', className: 'Year 3 Class A', score: 72 },
  { name: 'Isabel Fang', className: 'Year 3 Class A', score: 88 },
  { name: 'Jason Liu', className: 'Year 3 Class A', score: 78 },
];
