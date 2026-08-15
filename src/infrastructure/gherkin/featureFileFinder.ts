import { glob } from 'node:fs/promises';

/**
 * Expands the patterns written on the command line into the files to run.
 *
 * Sorted and de-duplicated: a run has to be repeatable, and overlapping patterns
 * should not make a file run twice. Lexicographic order is the order the results
 * are then reported in.
 */
export class FeatureFileFinder {
  async find(patterns: readonly string[]): Promise<readonly string[]> {
    const filePaths = new Set<string>();

    for (const pattern of patterns) {
      for await (const filePath of glob(pattern)) {
        filePaths.add(filePath);
      }
    }

    return [...filePaths].sort((left, right) => left.localeCompare(right));
  }
}
