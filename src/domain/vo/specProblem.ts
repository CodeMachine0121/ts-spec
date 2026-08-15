/**
 * Something wrong with the specification itself, found before anything ran.
 *
 * Every field here exists so the reader can go straight to the place at fault:
 * a message without a file and a line is a puzzle rather than a report. The line
 * and the scenario are nullable only because a whole file can fail to parse
 * before any scenario is known.
 */
export type specProblem = {
  readonly filePath: string;
  readonly lineNumber: number | null;
  readonly scenarioName: string | null;
  readonly message: string;
};
