import { type FieldAssertion } from '../../domain/entity/fieldAssertion.js';
import { RequestBody } from '../../domain/entity/requestBody.js';
import { type RoutingPath } from '../../domain/entity/routingPath.js';
import { Scenario } from '../../domain/entity/scenario.js';
import { ScenarioCall } from '../../domain/entity/scenarioCall.js';
import { StatusCodeAssertion } from '../../domain/entity/statusCodeAssertion.js';
import { type httpMethod } from '../../domain/vo/httpMethod.js';
import { type namedParameter } from '../../domain/vo/namedParameter.js';
import { type requestBodyRow } from '../../domain/vo/requestBodyRow.js';
import { type specProblem } from '../../domain/vo/specProblem.js';

/**
 * A scenario part-way through being read, and everything found wrong with it.
 *
 * Reading never stops at the first mistake: a writer fixing a feature file wants
 * every problem in it at once, so each sentence records what it found and the
 * draft only refuses to become a scenario at the end.
 *
 * Each `record` method owns the "written twice" rule for its own sentence, so no
 * sentence has to remember it — the specification allows one of each.
 */
export class ScenarioDraft {
  readonly problems: specProblem[] = [];
  readonly fieldAssertions: FieldAssertion[] = [];
  method: httpMethod | null = null;
  routingPath: RoutingPath | null = null;
  queryParameters: readonly namedParameter[] | null = null;
  pathParameters: readonly namedParameter[] | null = null;
  bodyRows: readonly requestBodyRow[] | null = null;
  statusCode: number | null = null;

  constructor(
    private readonly filePath: string,
    readonly name: string,
    readonly lineNumber: number,
  ) {}

  noteProblem(lineNumber: number, message: string): void {
    this.problems.push({
      filePath: this.filePath,
      lineNumber,
      scenarioName: this.name,
      message,
    });
  }

  recordCall(method: httpMethod, routingPath: RoutingPath, lineNumber: number): void {
    if (this.method !== null) {
      this.noteProblem(
        lineNumber,
        'A scenario may only call one endpoint; there is already a Given sentence above.',
      );
      return;
    }

    this.method = method;
    this.routingPath = routingPath;
  }

  recordBody(rows: readonly requestBodyRow[], lineNumber: number): void {
    if (this.bodyRows !== null) {
      this.noteProblem(lineNumber, 'The request body is described twice.');
      return;
    }

    this.bodyRows = rows;
  }

  recordQueryParameters(parameters: readonly namedParameter[], lineNumber: number): void {
    if (this.queryParameters !== null) {
      this.noteProblem(lineNumber, 'The query parameters are described twice.');
      return;
    }

    this.queryParameters = parameters;
  }

  recordPathParameters(parameters: readonly namedParameter[], lineNumber: number): void {
    if (this.pathParameters !== null) {
      this.noteProblem(lineNumber, 'The path parameters are described twice.');
      return;
    }

    this.pathParameters = parameters;
  }

  recordStatusCode(statusCode: number, lineNumber: number): void {
    if (this.statusCode !== null) {
      this.noteProblem(lineNumber, 'The status code is expected twice.');
      return;
    }

    this.statusCode = statusCode;
  }

  recordFieldAssertions(assertions: readonly FieldAssertion[]): void {
    this.fieldAssertions.push(...assertions);
  }

  /**
   * The finished scenario, or nothing when anything at all was wrong with it.
   *
   * Path parameters are substituted here rather than at run time: the values are
   * written in the feature file, so a placeholder with no value is a mistake in
   * the specification and belongs with the other parse problems.
   */
  toScenario(): Scenario | null {
    /**
     * Anything already found wrong is reported on its own. The structural checks
     * below would otherwise pile a second complaint on top of the first — a
     * rejected `Given` sentence reads as a missing one, and a rejected token
     * reads as a missing `Then` — which sends the writer looking in the wrong
     * place.
     */
    if (this.problems.length > 0) {
      return null;
    }

    if (this.method === null || this.routingPath === null) {
      this.noteProblem(
        this.lineNumber,
        'The scenario has no "Given I call <METHOD> <path>" sentence.',
      );
      return null;
    }

    if (this.statusCode === null && this.fieldAssertions.length === 0) {
      this.noteProblem(
        this.lineNumber,
        'The scenario expects nothing of the response; it needs a Then sentence.',
      );
      return null;
    }

    const substitution = this.routingPath.substitute(this.pathParameters ?? []);

    if (!substitution.substituted) {
      this.noteProblem(this.lineNumber, substitution.reason);
      return null;
    }

    return new Scenario(
      this.name,
      this.lineNumber,
      new ScenarioCall(
        this.method,
        substitution.path,
        this.queryParameters ?? [],
        new RequestBody(this.bodyRows ?? []),
      ),
      this.statusCode === null ? null : new StatusCodeAssertion(this.statusCode),
      this.fieldAssertions,
    );
  }
}
