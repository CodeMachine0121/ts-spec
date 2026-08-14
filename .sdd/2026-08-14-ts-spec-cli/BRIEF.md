# BRIEF — ts-spec CLI (Executable API Specifications)

> Requirements agreement. This document answers _why we are building this, how far it goes, and what it deliberately excludes_. It contains **no implementation detail** — see `PRD.md` for that.

- **Feature slice**: `2026-08-14-ts-spec-cli`
- **Status**: Requirements agreed, implementation pending
- **Date**: 2026-08-14

---

## 1. Problem statement

The expected behaviour of an API currently lives in three places, and none of them stay in sync:

1. **In someone's head.** "This endpoint should return 400 when email is missing" exists only in the memory of whoever wrote it.
2. **In a Postman collection.** Requests without assertions, or assertions buried in a JavaScript tab nobody maintains. It is also a machine-generated JSON blob, so the diff in code review is unreadable.
3. **In test code.** Assertions exist, but they are surrounded by framework scaffolding — mocks, fixtures, setup and teardown. Non-engineers cannot read it, and engineers will not open it to change one field.

The result: **there is no single source of truth for an API's behaviour that is simultaneously documentation and verification.** Documentation is written and then rots. Tests are written and then go unread.

## 2. The position we are taking

**Write the expected behaviour of an API as a Gherkin feature file, and have a CLI execute it directly.**

One feature file plays two roles at once:

- **For humans**: a Given-When-Then table that a non-engineer can read to learn what an endpoint accepts and returns.
- **For machines**: input the CLI uses to genuinely call the API and genuinely compare the response.

The core position: **the specification and its verification should not be two separate artefacts.** Documentation rots because it cannot fail. Once the document _is_ the test that goes red, drift has nowhere to hide.

### The key difference from Cucumber

Gherkin in the Cucumber ecosystem requires a **step definition** — glue code — for every sentence. That is precisely where adoption stalls: to write `Given I call POST /api/users`, you must first write TypeScript wiring it to an HTTP client.

**ts-spec ships a fixed set of built-in step sentences, so users write no step definitions at all.** Install it, write a `.feature` file, run it. There is no glue layer in between.

The cost is that sentences cannot be freely extended. This is a deliberate trade: **constrained sentences in exchange for zero glue.** Any proposal to let users define their own steps is in direct conflict with the reason this tool exists.

## 3. Users and usage

- **Primary users**: James Hsueh and backend engineers on the same project.
- **Secondary readers**: QA and frontend engineers who need to confirm API behaviour (they read feature files without running the CLI).
- **Typical situations**:
  - After changing an endpoint, run `ts-spec` locally to confirm no existing contract broke.
  - A CI pipeline runs every feature file against staging; a red result blocks deployment.
  - Before building a new endpoint, write the feature file describing expected behaviour, then implement until it goes green (specification first).

## 4. Scope

### 4.1 In scope (first version)

| Capability                   | Description                                                                                               |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------- |
| Read and parse feature files | Standard Gherkin `.feature`; a glob may supply many files at once                                         |
| Built-in step sentences      | Fixed English sentences — **users write no step definitions**                                             |
| Call APIs                    | GET / POST / PUT / PATCH / DELETE, with query string and path parameters                                  |
| Assemble the request body    | Derive the request body from the feature file table and send it, including nested structures              |
| Verify status code           | Exact comparison                                                                                          |
| Verify response fields       | (a) exact value comparison (b) existence, type, and non-empty assertions (c) array and partial comparison |
| Base URL from the CLI        | Environment detail stays out of the feature file                                                          |
| Headers from the CLI         | Credentials such as tokens stay out of the feature file                                                   |
| Timeout protection           | 30-second per-request default                                                                             |
| Non-JSON response tolerance  | A readable error when the response is not JSON or has no body, rather than a crash                        |
| Terminal report              | Per-scenario pass or fail, expected-versus-actual diff on failure, closing totals                         |
| Request and response dump    | On failure, the request actually sent and the full response received                                      |
| JSON report file             | Structured results written to disk for other tools to consume                                             |
| CI friendly                  | Non-zero exit code when anything fails                                                                    |

### 4.2 Out of scope (explicitly excluded from the first version)

| Excluded                                              | Reason                                                                                                                                                                   |
| :---------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scenario Outline / Examples**                       | Parameterised scenarios are valuable but not essential; writing one scenario per data set is enough to start. Add it once repetition is a demonstrated pain.             |
| **Variable passing between scenarios**                | One scenario is one independent call with no shared state. Authentication is solved by a CLI header, so "log in first, then use the token" orchestration is unnecessary. |
| **Authentication flow orchestration**                 | As above. The user obtains a token themselves and passes it via `--header`.                                                                                              |
| **JUnit XML report**                                  | The JSON report already satisfies integration needs. Add XML only when a specific CI test-report UI must be fed.                                                         |
| **Response header verification**                      | Current verification needs centre on the body and the status code.                                                                                                       |
| **Parallel execution**                                | Readable output and predictable behaviour come first; performance is not the bottleneck.                                                                                 |
| **Custom step sentences / plugin mechanism**          | In direct conflict with the zero-glue position.                                                                                                                          |
| **File upload / multipart / non-JSON request bodies** | No such need yet.                                                                                                                                                        |
| **A configuration file for multiple environments**    | Base URL and headers come from CLI arguments only; we do not introduce configuration as a concept.                                                                       |

## 5. Key decisions and rationale

| Decision            | Choice                              | Rationale                                                                                                                                                               |
| :------------------ | :---------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature file format | **Standard Gherkin `.feature`**     | Mature ecosystem, editor syntax highlighting, and an existing shared vocabulary. We do not invent a format.                                                             |
| Gherkin parsing     | **`@cucumber/gherkin`**             | Gherkin has many syntactic edge cases (localisation, comments, doc strings, escaping). Writing our own parser is pure wheel reinvention.                                |
| Step sentences      | **Built-in, fixed, English**        | Zero step definitions is the reason this tool exists. English matches the commit message convention and keeps the door open to open-sourcing it.                        |
| Scenario model      | **A fully independent single call** | Chaining scenarios introduces state management, ordering dependencies, and failure cascades — a large jump in complexity for something the first version does not need. |
| Base URL source     | **CLI argument**                    | A feature file must stay environment-neutral; the same specification has to run against local, staging, and production.                                                 |
| Routing path source | **Feature file**                    | The path is part of the API contract, therefore part of the specification. The base URL is a deployment detail and is not.                                              |
| Header source       | **CLI argument**                    | Tokens are secrets and must never enter version control, and they differ per environment.                                                                               |
| Runtime             | **Bun + TypeScript**                | Consistent with existing project conventions; Bun's startup speed is noticeable for a CLI.                                                                              |
| Architecture        | **Clean / Onion layering**          | Follows existing project conventions, with role words adjusted for a CLI context (Controller becomes Command; a Reporter role is added).                                |

## 6. Definition of done

The first version is complete when all of the following hold:

1. It runs a feature file containing several scenarios and reports pass or fail for each.
2. On failure, the terminal output alone reveals **which scenario, which field, what was expected, and what was actually received** — with no extra logging and no debugger.
3. The exit code is 0 when everything passes and non-zero when anything fails, so it can be dropped into CI as-is.
4. Adding verification for a new endpoint requires **only a new feature file, and no TypeScript at all**.

Criterion 4 is the core value proposition. If glue code is still required once this is built, the tool has no reason to exist.

## 7. Known risks

| Risk                                                   | Impact                                                                                                                 | Response                                                                                                                                        |
| :----------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| **The fixed sentences are not expressive enough**      | A user hits a verification the built-in sentences cannot express, and the tool is immediately useless to them          | Keep the first version deliberately narrow and try it on real APIs quickly, so gaps are exposed by actual use rather than guessed at in advance |
| **Type inference on table values surprises people**    | Everything in a Gherkin table is a string — should `123` be a number or a string? Guessing wrong means a wrong verdict | The PRD fixes the inference rules explicitly and provides a double-quote escape hatch to force a string                                         |
| **No variable passing blocks APIs with preconditions** | Situations such as "fetch the resource just created" cannot be expressed                                               | Accept the limitation for the first version. If it becomes the dominant obstacle, it is the top item for the second.                            |
| **Partial comparison can mask problems**               | Only listed fields are verified, so an unexpected extra field in the response goes unnoticed                           | Define it explicitly as intended behaviour and document it; introduce a strict mode later if the need is demonstrated                           |

## 8. Candidates for later stages (not committed)

In order of expected value:

1. Scenario Outline / Examples (parameterised scenarios)
2. Variable passing between scenarios (`@capture` a value, reference it later)
3. Strict comparison mode (no unexpected fields permitted in the response)
4. Response header verification
5. JUnit XML report
6. Parallel execution
