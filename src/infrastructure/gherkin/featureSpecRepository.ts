import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { IdGenerator, type FeatureChild, type GherkinDocument } from '@cucumber/messages';
import { readFile } from 'node:fs/promises';
import { FeatureSpec } from '../../domain/entity/featureSpec.js';
import { type Scenario } from '../../domain/entity/scenario.js';
import { type IFeatureSpecRepository } from '../../domain/interface/iFeatureSpecRepository.js';
import { type specProblem } from '../../domain/vo/specProblem.js';
import { type specReadOutcome } from '../../domain/vo/specReadOutcome.js';
import { FeatureFileFinder } from './featureFileFinder.js';
import { type gherkinParseFailure } from './gherkinParseFailure.js';
import { ParseFailureReader } from './parseFailureReader.js';
import { ScenarioTranslator } from './scenarioTranslator.js';

/**
 * Constructs that standard Gherkin allows but this tool does not, each with the
 * reason rather than a bare refusal. They are excluded because every one of them
 * multiplies or shares state between scenarios, and a scenario here is one
 * independent call.
 */
const unsupportedConstructs = {
  background:
    'Background is not supported: each scenario is one independent call, with no shared setup.',
  rule: 'Rule is not supported in this version.',
  scenarioOutline:
    'Scenario Outline and Examples are not supported in this version; write each case as its own scenario.',
};

/**
 * Reads `.feature` files into feature specifications.
 *
 * The Gherkin AST reaches exactly this far and no further: everything below is
 * entities, which is what makes the parser replaceable without touching a single
 * rule about how an assertion behaves.
 *
 * Every file is read before any is returned, and one problem anywhere means
 * nothing is returned at all — a specification is either sound or it does not
 * run.
 */
export class FeatureSpecRepository implements IFeatureSpecRepository {
  constructor(
    private readonly featureFileFinder: FeatureFileFinder = new FeatureFileFinder(),
    private readonly scenarioTranslator: ScenarioTranslator = new ScenarioTranslator(),
    private readonly parseFailureReader: ParseFailureReader = new ParseFailureReader(),
    private readonly parser: Parser<GherkinDocument> = new Parser(
      new AstBuilder(IdGenerator.uuid()),
      new GherkinClassicTokenMatcher(),
    ),
  ) {}

  async readAll(patterns: readonly string[]): Promise<specReadOutcome> {
    const filePaths = await this.featureFileFinder.find(patterns);

    if (filePaths.length === 0) {
      return {
        read: false,
        problems: [
          {
            filePath: patterns.join(', '),
            lineNumber: null,
            scenarioName: null,
            message: `No feature files matched ${patterns.map((pattern) => `"${pattern}"`).join(', ')}.`,
          },
        ],
      };
    }

    const featureSpecs: FeatureSpec[] = [];
    const problems: specProblem[] = [];

    for (const filePath of filePaths) {
      const reading = await this.readOne(filePath);

      problems.push(...reading.problems);

      if (reading.featureSpec !== null) {
        featureSpecs.push(reading.featureSpec);
      }
    }

    return problems.length > 0 ? { read: false, problems } : { read: true, featureSpecs };
  }

  async readOne(filePath: string): Promise<{
    readonly featureSpec: FeatureSpec | null;
    readonly problems: readonly specProblem[];
  }> {
    const document = await this.parse(filePath);

    if (!document.parsed) {
      return { featureSpec: null, problems: document.problems };
    }

    const feature = document.value.feature;

    if (feature === undefined) {
      return {
        featureSpec: null,
        problems: [
          {
            filePath,
            lineNumber: null,
            scenarioName: null,
            message: 'The file describes no Feature.',
          },
        ],
      };
    }

    const problems: specProblem[] = [];
    const scenarios: Scenario[] = [];

    for (const child of feature.children) {
      const unsupported = this.unsupportedIn(child, filePath);

      if (unsupported !== null) {
        problems.push(unsupported);
        continue;
      }

      if (child.scenario === undefined) {
        continue;
      }

      const translation = this.scenarioTranslator.translate(child.scenario, filePath);

      problems.push(...translation.problems);

      if (translation.scenario !== null) {
        scenarios.push(translation.scenario);
      }
    }

    return {
      featureSpec: problems.length > 0 ? null : new FeatureSpec(filePath, feature.name, scenarios),
      problems,
    };
  }

  unsupportedIn(child: FeatureChild, filePath: string): specProblem | null {
    if (child.background !== undefined) {
      return {
        filePath,
        lineNumber: child.background.location.line,
        scenarioName: null,
        message: unsupportedConstructs.background,
      };
    }

    if (child.rule !== undefined) {
      return {
        filePath,
        lineNumber: child.rule.location.line,
        scenarioName: null,
        message: unsupportedConstructs.rule,
      };
    }

    if (child.scenario !== undefined && child.scenario.examples.length > 0) {
      return {
        filePath,
        lineNumber: child.scenario.location.line,
        scenarioName: child.scenario.name,
        message: unsupportedConstructs.scenarioOutline,
      };
    }

    return null;
  }

  async parse(
    filePath: string,
  ): Promise<
    | { readonly parsed: true; readonly value: GherkinDocument }
    | { readonly parsed: false; readonly problems: readonly specProblem[] }
  > {
    try {
      return { parsed: true, value: this.parser.parse(await readFile(filePath, 'utf8')) };
    } catch (reason) {
      return {
        parsed: false,
        problems: this.parseFailureReader.read(reason as gherkinParseFailure, filePath),
      };
    }
  }
}
