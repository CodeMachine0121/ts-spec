import type { HttpResult } from './httpSupport.ts';
import type { StudentRepository } from './studentRepository.ts';
import {
  buildStatisticResult,
  calculateAverage,
  calculateMedian,
  calculatePercentile95,
  calculateStandardDeviation,
} from './gradeStatistics.ts';

/**
 * The analytics half of the API: one endpoint per class-wide measure, each answering a
 * single question about the current scores held by the repository.
 */

export const getAverage = (repository: StudentRepository): HttpResult => {
  const scores = repository.collectScores();

  return {
    status: 200,
    body: buildStatisticResult(
      'average',
      'arithmeticMean',
      calculateAverage(scores),
      scores.length,
    ),
  };
};

export const getStandardDeviation = (repository: StudentRepository): HttpResult => {
  const scores = repository.collectScores();

  return {
    status: 200,
    body: buildStatisticResult(
      'standardDeviation',
      'population',
      calculateStandardDeviation(scores),
      scores.length,
    ),
  };
};

export const getMedian = (repository: StudentRepository): HttpResult => {
  const scores = repository.collectScores();

  return {
    status: 200,
    body: buildStatisticResult('median', 'middleValue', calculateMedian(scores), scores.length),
  };
};

export const getPercentile95 = (repository: StudentRepository): HttpResult => {
  const scores = repository.collectScores();

  return {
    status: 200,
    body: buildStatisticResult(
      'p95',
      'linearInterpolation',
      calculatePercentile95(scores),
      scores.length,
    ),
  };
};
