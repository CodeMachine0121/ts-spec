import { type expectationOutcome } from '@/domain/vo/expectationOutcome';

/** Narrows an outcome to its failure, so a test can assert on the reason. */
export const failureReasonOf = (outcome: expectationOutcome): string => {
  if (outcome.held) {
    throw new Error('expected the expectation to fail, but it held');
  }

  return outcome.failureReason;
};
