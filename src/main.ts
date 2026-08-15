#!/usr/bin/env node
import { RunSpecApplication } from './application/runSpecApplication.js';
import { RunSpecCommand } from './controller/runSpecCommand.js';
import { SpecExecutionService } from './domain/service/specExecutionService.js';
import { type IReporter } from './domain/interface/iReporter.js';
import { FeatureSpecRepository } from './infrastructure/gherkin/featureSpecRepository.js';
import { ApiRequestProxy } from './infrastructure/http/apiRequestProxy.js';
import { ConsoleReporter } from './infrastructure/report/consoleReporter.js';
import { JsonReporter } from './infrastructure/report/jsonReporter.js';

/**
 * Composition root. Everything is constructed here and nowhere else, which is
 * what keeps every other class free to be handed a test double instead.
 *
 * The arguments are read before the reporters are built, because `--output` and
 * `--verbose` decide which reporters there are.
 */
const command = new RunSpecCommand();
const request = command.readRequest(process.argv);

const reporters: IReporter[] = [
  new ConsoleReporter(request.verbose),
  ...(request.outputPath === null ? [] : [new JsonReporter(request.outputPath)]),
];

const application = new RunSpecApplication(
  new SpecExecutionService(new FeatureSpecRepository(), new ApiRequestProxy()),
  reporters,
);

process.exitCode = await command.run(request, application);
