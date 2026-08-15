/**
 * Commander's reading of the options, before any of it is checked.
 *
 * Everything arrives as text because that is what a command line is; turning it
 * into a `runSpecRequest` is where the checking happens.
 */
export type runSpecOptions = {
  readonly baseUrl: string;
  readonly header: readonly string[];
  readonly timeout: string;
  readonly output?: string;
  readonly verbose: boolean;
};
