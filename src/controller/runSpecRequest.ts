import { type namedParameter } from '../domain/vo/namedParameter.js';

/**
 * One invocation, as read from argv.
 *
 * Everything a run needs is here and nowhere else: this tool has no
 * configuration file and no environment variables, so the complete conditions of
 * a run are always visible in the command that started it.
 */
export type runSpecRequest = {
  readonly patterns: readonly string[];
  readonly baseUrl: string;
  readonly headers: readonly namedParameter[];
  readonly timeoutMilliseconds: number;
  readonly outputPath: string | null;
  readonly verbose: boolean;
};
