#!/usr/bin/env node
import { Command } from 'commander';
import { allPassedExitCode, usageErrorExitCode } from './shared/exitCode.js';

/**
 * Composition root. The CLI surface below matches PRD section 5.1; the wiring of
 * `RunSpecCommand` and its dependencies lands with the first use case.
 */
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
  .option('--timeout <milliseconds>', 'per-request timeout in milliseconds', '30000')
  .option('--output <file>', 'additionally write a JSON report to this path')
  .option('--verbose', 'also dump request and response for passing scenarios', false)
  .action((): void => {
    process.stderr.write('ts-spec: the spec runner is not implemented yet.\n');
    process.exitCode = usageErrorExitCode;
  });

/**
 * Commander exits with 1 on a usage error, but PRD section 5.4 reserves 1 for a
 * failing scenario and requires 2 for a wrong invocation. Help and version output
 * remain a successful invocation.
 */
program.exitOverride((commanderError): never => {
  process.exit(commanderError.exitCode === 0 ? allPassedExitCode : usageErrorExitCode);
});

program.parse();
