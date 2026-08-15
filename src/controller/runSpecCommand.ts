import { Command } from 'commander';
import { type RunSpecApplication } from '../application/runSpecApplication.js';
import { type specRunResultDto } from '../domain/dto/specRunResultDto.js';
import { type namedParameter } from '../domain/vo/namedParameter.js';
import {
  allPassedExitCode,
  scenarioFailedExitCode,
  usageErrorExitCode,
  type ExitCode,
} from '../shared/exitCode.js';
import { HeaderReader } from './headerReader.js';
import { type runSpecOptions } from './runSpecOptions.js';
import { type runSpecRequest } from './runSpecRequest.js';

const defaultTimeoutMilliseconds = '30000';

/**
 * The CLI entry point: argv in, exit code out.
 *
 * Reading the arguments and running them are two steps because the reporters
 * depend on what the arguments said — `--output` and `--verbose` decide which
 * reporters exist at all, so the composition root builds them in between.
 *
 * No business logic lives here. The exit code is a translation of the result,
 * not a judgement about it: the result already says what happened.
 */
export class RunSpecCommand {
  constructor(private readonly headerReader: HeaderReader = new HeaderReader()) {}

  readRequest(argv: readonly string[]): runSpecRequest {
    const program = new Command();

    program
      .name('ts-spec')
      .description('Read Gherkin feature files, call APIs, and verify their responses')
      .version('0.1.0')
      .argument('<patterns...>', 'one or more feature file paths or globs')
      .requiredOption('--base-url <url>', 'API base URL, joined with each feature file path')
      .option(
        '--header <header>',
        'a header applied to every request, as "Name: value"; repeatable',
        (value: string, previous: string[]): string[] => [...previous, value],
        [],
      )
      .option(
        '--timeout <milliseconds>',
        'per-request timeout in milliseconds',
        defaultTimeoutMilliseconds,
      )
      .option('--output <file>', 'additionally write a JSON report to this path')
      .option('--verbose', 'also dump request and response for passing scenarios', false);

    /**
     * Commander exits with 1 on a usage error, but 1 is reserved for a failing
     * scenario. Help and version output remain a successful invocation.
     */
    program.exitOverride((commanderError): never => {
      process.exit(commanderError.exitCode === 0 ? allPassedExitCode : usageErrorExitCode);
    });

    program.parse([...argv]);

    const options = program.opts<runSpecOptions>();
    const headers: namedParameter[] = [];

    for (const written of options.header) {
      const header = this.headerReader.read(written);

      if (header === null) {
        program.error(`error: --header ${JSON.stringify(written)} is not written as "Name: value"`);
      } else {
        headers.push(header);
      }
    }

    const timeoutMilliseconds = Number(options.timeout);

    if (!Number.isInteger(timeoutMilliseconds) || timeoutMilliseconds <= 0) {
      program.error(
        `error: --timeout ${JSON.stringify(options.timeout)} is not a whole number of milliseconds`,
      );
    }

    return {
      patterns: program.args,
      baseUrl: options.baseUrl,
      headers,
      timeoutMilliseconds,
      outputPath: options.output ?? null,
      verbose: options.verbose,
    };
  }

  async run(request: runSpecRequest, application: RunSpecApplication): Promise<ExitCode> {
    const result = await application.run(
      request.patterns,
      request.baseUrl,
      request.headers,
      request.timeoutMilliseconds,
    );

    return this.exitCodeFor(result);
  }

  exitCodeFor(result: specRunResultDto): ExitCode {
    if (result.parseProblems.length > 0) {
      return usageErrorExitCode;
    }

    return result.summary.failedScenarioCount > 0 ? scenarioFailedExitCode : allPassedExitCode;
  }
}
