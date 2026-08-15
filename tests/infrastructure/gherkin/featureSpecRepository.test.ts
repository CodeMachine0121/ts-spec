import { describe, expect, it } from 'vitest';
import { FeatureSpecRepository } from '@/infrastructure/gherkin/featureSpecRepository';
import { RequestHeaders } from '@/domain/entity/requestHeaders';
import { RequestUrl } from '@/domain/entity/requestUrl';
import { type specProblem } from '@/domain/vo/specProblem';

const testdata = 'tests/infrastructure/gherkin/testdata';

const readProblems = async (fileName: string): Promise<readonly specProblem[]> => {
  const outcome = await new FeatureSpecRepository().readAll([`${testdata}/${fileName}`]);

  if (outcome.read) {
    throw new Error(`${fileName} was expected to be refused, but it parsed.`);
  }

  return outcome.problems;
};

/**
 * Error messages are part of this tool's product surface, so they are asserted
 * here rather than left to change silently: a message that does not say which
 * file, which line, and which scenario is a defect.
 */
describe('reading feature specifications', () => {
  it('reads a whole file into scenarios, with the request each one describes', async () => {
    const outcome = await new FeatureSpecRepository().readAll([`${testdata}/valid.feature`]);

    if (!outcome.read) {
      throw new Error('the file was expected to parse');
    }

    const [featureSpec] = outcome.featureSpecs;
    expect(featureSpec?.name).toBe('Users');
    expect(featureSpec?.scenarios.map((scenario) => scenario.name)).toEqual([
      'create a user',
      'read a user',
    ]);

    const request = featureSpec?.scenarios[0]?.buildApiRequest(
      new RequestUrl('http://localhost:3000/'),
      new RequestHeaders([]),
    );

    expect(request?.method).toBe('POST');
    expect(request?.url).toBe('http://localhost:3000/api/users');
    expect(request?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(request?.body).toEqual({
      name: 'James',
      profile: { age: 30, tags: ['backend'] },
      reference: '123',
      active: true,
    });
  });

  it('substitutes path parameters and appends query parameters while parsing', async () => {
    const outcome = await new FeatureSpecRepository().readAll([`${testdata}/valid.feature`]);

    if (!outcome.read) {
      throw new Error('the file was expected to parse');
    }

    const request = outcome.featureSpecs[0]?.scenarios[1]?.buildApiRequest(
      new RequestUrl('http://localhost:3000'),
      new RequestHeaders([]),
    );

    expect(request?.url).toBe('http://localhost:3000/api/users/42?include=orders');
    expect(request?.body).toBeNull();
  });

  it('ignores tags rather than refusing them', async () => {
    const outcome = await new FeatureSpecRepository().readAll([`${testdata}/tagged.feature`]);

    expect(outcome.read).toBe(true);
  });

  it('names the file, the line, the scenario, and the closest sentence it knows', async () => {
    const [problem] = await readProblems('unknownSentence.feature');

    expect(problem?.filePath).toContain('unknownSentence.feature');
    expect(problem?.lineNumber).toBe(5);
    expect(problem?.scenarioName).toBe('a sentence nobody defined');
    expect(problem?.message).toContain('When the request body is');
  });

  it('says which headings a table must have', async () => {
    const [problem] = await readProblems('wrongHeadings.feature');

    expect(problem?.message).toContain('| field | value |');
    expect(problem?.lineNumber).toBe(5);
  });

  it('refuses an unknown assertion token instead of comparing it as text', async () => {
    const [problem] = await readProblems('unknownToken.feature');

    expect(problem?.message).toContain('@isEmail');
    expect(problem?.message).toContain('@exists');
  });

  it('refuses an assertion token written in a request body', async () => {
    const [problem] = await readProblems('tokenInRequestBody.feature');

    expect(problem?.message).toContain('@exists');
    expect(problem?.message).toMatch(/request body/i);
  });

  it('refuses a scenario that calls nothing', async () => {
    const [problem] = await readProblems('missingGiven.feature');

    expect(problem?.message).toContain('Given I call');
    expect(problem?.scenarioName).toBe('nothing is called');
  });

  it('refuses steps written out of order', async () => {
    const [problem] = await readProblems('outOfOrder.feature');

    expect(problem?.message).toMatch(/order Given, When, Then/i);
  });

  it('says why Background and Scenario Outline are unsupported', async () => {
    const problems = await readProblems('unsupported.feature');
    const messages = problems.map((problem) => problem.message).join('\n');

    expect(messages).toMatch(/Background is not supported/i);
    expect(messages).toMatch(/Scenario Outline/i);
  });

  it('refuses everything at once when one file among several is wrong', async () => {
    const outcome = await new FeatureSpecRepository().readAll([
      `${testdata}/valid.feature`,
      `${testdata}/unknownToken.feature`,
    ]);

    expect(outcome.read).toBe(false);
  });

  it('says which patterns matched nothing', async () => {
    const outcome = await new FeatureSpecRepository().readAll(['tests/nothing/*.feature']);

    if (outcome.read) {
      throw new Error('an empty match was expected to be refused');
    }

    expect(outcome.problems[0]?.message).toContain('tests/nothing/*.feature');
  });
});
