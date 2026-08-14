import type { StatisticResult } from './types.ts';

/**
 * The four class-wide measures the API exposes, each behind its own endpoint.
 *
 * Every value is rounded to two decimal places so a feature file can assert an exact
 * number without fighting floating point noise. An empty class has no distribution at
 * all, so each measure returns `null` rather than a misleading `0`.
 */

const roundToTwoDecimalPlaces = (value: number): number => Math.round(value * 100) / 100;

const sortAscending = (scores: number[]): number[] =>
  [...scores].sort((left, right) => left - right);

/** The arithmetic mean of the class. */
export const calculateAverage = (scores: number[]): number | null => {
  if (scores.length === 0) {
    return null;
  }

  const total = scores.reduce((runningTotal, score) => runningTotal + score, 0);
  return roundToTwoDecimalPlaces(total / scores.length);
};

/**
 * The population standard deviation: the class is the whole population being described,
 * not a sample drawn from a larger group, so the squared deviations are divided by N
 * rather than by N - 1.
 */
export const calculateStandardDeviation = (scores: number[]): number | null => {
  if (scores.length === 0) {
    return null;
  }

  const mean = scores.reduce((runningTotal, score) => runningTotal + score, 0) / scores.length;
  const squaredDeviationTotal = scores.reduce(
    (runningTotal, score) => runningTotal + (score - mean) ** 2,
    0,
  );

  return roundToTwoDecimalPlaces(Math.sqrt(squaredDeviationTotal / scores.length));
};

/** The middle score, or the mean of the two middle scores when the class size is even. */
export const calculateMedian = (scores: number[]): number | null => {
  if (scores.length === 0) {
    return null;
  }

  const sorted = sortAscending(scores);
  const middleIndex = Math.floor(sorted.length / 2);
  const upperMiddle = sorted[middleIndex] ?? 0;

  if (sorted.length % 2 === 1) {
    return roundToTwoDecimalPlaces(upperMiddle);
  }

  const lowerMiddle = sorted[middleIndex - 1] ?? 0;
  return roundToTwoDecimalPlaces((lowerMiddle + upperMiddle) / 2);
};

/**
 * The 95th percentile, using linear interpolation between the two neighbouring scores
 * (the same definition as Excel's `PERCENTILE.INC` and NumPy's default). With ten
 * students the rank lands at 8.55, so the answer sits between the 9th and 10th scores
 * instead of snapping to whichever student happens to occupy a rank.
 */
export const calculatePercentile95 = (scores: number[]): number | null => {
  if (scores.length === 0) {
    return null;
  }

  const sorted = sortAscending(scores);
  const rank = 0.95 * (sorted.length - 1);
  const lowerIndex = Math.floor(rank);
  const upperIndex = Math.ceil(rank);
  const lowerScore = sorted[lowerIndex] ?? 0;
  const upperScore = sorted[upperIndex] ?? 0;

  return roundToTwoDecimalPlaces(lowerScore + (upperScore - lowerScore) * (rank - lowerIndex));
};

export const buildStatisticResult = (
  metric: string,
  method: string,
  value: number | null,
  sampleSize: number,
): StatisticResult => ({ metric, value, method, sampleSize });
