# ts-spec

A CLI tool that reads standard Gherkin `.feature` files, follows their Given-When-Then
steps to call an API, and verifies the response status code and body fields.

**An API's specification document is itself the executable verification.** One feature file
is at once the human-readable contract and the machine-run test, and it cannot rot, because
it can fail.

```gherkin
Feature: Class grade statistics

  Scenario: report the average score of the class
    Given I call GET /statistics/average
    Then the status code should be 200
    And the response fields should be
      | path       | value          |
      | metric     | average        |
      | method     | arithmeticMean |
      | value      | 79             |
      | sampleSize | 10             |
```

```
ts-spec "examples/features/*.feature" --base-url http://localhost:3000
```

## The difference from Cucumber

Cucumber needs a **step definition** — glue code — for every sentence you write. ts-spec
ships **a fixed set of built-in English step sentences, so you write no step definitions at
all**. Install it, write a `.feature` file, run it; there is no glue layer in between.

The cost is that the sentences cannot be freely extended. **That is a deliberate trade:
constrained sentences in exchange for zero glue.**

## Installation

Requires **Node.js 22 or newer** (the CLI expands globs with the built-in `fs.glob`).

```
npm install -g @ksz54213/ts-spec        # or: bun add -g @ksz54213/ts-spec
ts-spec "specs/*.feature" --base-url http://localhost:3000
```

Without a global install:

```
npx @ksz54213/ts-spec "specs/*.feature" --base-url http://localhost:3000
```

The published package is a single bundled file and pulls in no runtime dependencies.

## Local development

```
bun install
bun run test          # confirm green first
bun run dev -- "specs/*.feature" --base-url http://localhost:3000
```

## Try it against the example backend

The repository ships a small student grade API and a full set of acceptance criteria for
it — 23 scenarios, 101 assertions, written entirely in the built-in sentences.

```
examples/run-specs.sh                      # run every feature file
examples/run-specs.sh --verbose            # extra options are forwarded to ts-spec
PORT=3001 examples/run-specs.sh            # use a different port
```

The script builds the CLI, starts the backend, runs the specs against the built
`dist/main.js`, and shuts the backend down again whatever the outcome. It exits with
ts-spec's own exit code, so it drops straight into CI.

- [`examples/backend`](examples/backend) — the API under test: student CRUD plus average,
  standard deviation, median, and P95 of the class. No dependencies, no database.
- [`examples/features`](examples/features) — the acceptance criteria, and notes on what
  they do and do not cover.

## CLI interface

```
ts-spec <patterns...> --base-url <url> [options]

  <patterns...>          one or more feature file paths or globs (required)
  --base-url <url>       API base URL (required)
  --header <"K: V">      a header applied to every request; repeatable
  --timeout <ms>         per-request timeout, default 30000
  --output <file>        additionally write a JSON report file
  --verbose              also dump request and response for passing scenarios
```

**Exit codes**: `0` everything passed · `1` a scenario failed · `2` a usage or parse error.

Parse errors are caught up front, across all files: every feature file is parsed before
anything is sent, so a broken specification never calls half your API.

Credentials belong in `--header`, never in a feature file. Any header named
`authorization`, `cookie`, `token`, `secret`, or `api-key` is masked as `***` in both the
terminal output and the JSON report, because CI logs are public.

### Sending several headers

`--header` carries **one** header, written as `"Name: value"`. To send more than one, repeat
the option — every one of them is applied to every request.

```
ts-spec "specs/*.feature" \
  --base-url http://localhost:3000 \
  --header "Authorization: Bearer $TOKEN" \
  --header "X-Tenant-Id: acme" \
  --header "Content-Type: application/json"
```

The name and the value are split at the **first** colon and trimmed, so a value may contain
colons of its own — a bearer token or a URL routinely does.

There is no separator that packs several headers into one option: `--header "A: 1, B: 2"` is
read as a single header named `A` whose value is `1, B: 2`. A value that is not written as
`"Name: value"` at all — no colon, or nothing before the colon — is a usage error and exits
with `2`.

## The built-in sentences

One `Given`, three optional `When`s, and two `Then`s. That is the whole vocabulary.

| Sentence                             | Purpose                                                 |
| :----------------------------------- | :------------------------------------------------------ |
| `Given I call <METHOD> <path>`       | The call being specified; `<path>` may contain `{name}` |
| `When the request body is`           | A `field` / `value` table, assembled into nested JSON   |
| `When the query parameters are`      | A `name` / `value` table, appended to the URL           |
| `When the path parameters are`       | A `name` / `value` table, substituted into `{name}`     |
| `Then the status code should be`     | Exact status code comparison                            |
| `Then the response fields should be` | A `path` / `value` table of field expectations          |

Field paths nest freely: `data.items[0].name`. Values are typed by literal rules — `123` is
the number, `"123"` is the string, `true` is the boolean. Where a value is unpredictable,
use an assertion token instead: `@exists`, `@absent`, `@notEmpty`, `@isString`, `@isNumber`,
`@isBoolean`, `@isArray`, `@isObject`, `@isNull`, `@length(n)`, `@contains(v)`.

**Response comparison is partial**: only the paths listed in the table are verified, so an
extra field in the response is not a failure.

The complete specification, including the value literal rules and every token's exact
semantics, is [PRD chapter 4](.sdd/2026-08-14-ts-spec-cli/PRD.md).

## Commands

| Command              | Purpose                            |
| :------------------- | :--------------------------------- |
| `bun run test`       | Unit tests (Vitest)                |
| `bun run test:watch` | Unit tests in watch mode           |
| `bun run lint`       | ESLint (`lint:fix` to fix)         |
| `bun run typecheck`  | `tsgo --noEmit`                    |
| `bun run format`     | Prettier (`format:check` to check) |
| `bun run build`      | Bundle the CLI to `dist/`          |
| `bun run dev`        | Run the CLI from source            |

There are no environment variables, no `.env`, and no configuration file. Every runtime
input comes from CLI arguments, so the complete conditions of a run are explicit in the
command itself.

## Documentation

This project follows Spec-Driven Development; the documents are authoritative and are
updated in the same commit as the code.

- [`.sdd/2026-08-14-ts-spec-cli/PRD.md`](.sdd/2026-08-14-ts-spec-cli/PRD.md) — requirements,
  the built-in sentences, the CLI, and the acceptance scenarios
- [`.sdd/2026-08-14-ts-spec-cli/BRIEF.md`](.sdd/2026-08-14-ts-spec-cli/BRIEF.md) — the
  requirements agreement and what is deliberately excluded
- [`.sdd/UL-MAP.md`](.sdd/UL-MAP.md) — the ubiquitous language map
- [`CLAUDE.md`](CLAUDE.md) — architecture and engineering conventions
