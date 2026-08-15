import { type specRunResultDto } from '../domain/dto/specRunResultDto.js';
import { type IReporter } from '../domain/interface/iReporter.js';
import { type SpecExecutionService } from '../domain/service/specExecutionService.js';
import { type namedParameter } from '../domain/vo/namedParameter.js';

/**
 * The one use case this tool has: run a specification and report what happened.
 *
 * Every reporter sees the same result, and reporting is not conditional on the
 * outcome — a run that failed is exactly when a report file is most wanted.
 */
export class RunSpecApplication {
  constructor(
    private readonly specExecutionService: SpecExecutionService,
    private readonly reporters: readonly IReporter[],
  ) {}

  async run(
    patterns: readonly string[],
    baseUrl: string,
    headers: readonly namedParameter[],
    timeoutMilliseconds: number,
  ): Promise<specRunResultDto> {
    const result = await this.specExecutionService.execute(
      patterns,
      baseUrl,
      headers,
      timeoutMilliseconds,
    );

    for (const reporter of this.reporters) {
      await reporter.report(result);
    }

    return result;
  }
}
