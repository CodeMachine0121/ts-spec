/**
 * Which of the three parts of a scenario a sentence belongs to.
 *
 * Gherkin's `And` and `But` inherit the block above them, so a sentence's block
 * is what decides whether it was written in the right place — not its keyword.
 */
export type stepBlock = 'given' | 'when' | 'then';

/** Given before When before Then; a lower rank after a higher one is out of order. */
export const stepBlockRanks: Record<stepBlock, number> = { given: 0, when: 1, then: 2 };
