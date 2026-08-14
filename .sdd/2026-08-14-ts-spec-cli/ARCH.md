# ts-spec CLI — Architecture Design

**Status:** Confirmed
**Source PRD:** `.sdd/2026-08-14-ts-spec-cli/PRD.md`
**Tech context:** TypeScript · Bun · Clean / Onion Architecture · type-checked by `tsgo`

---

## 1. Design Goal & Guiding Principle

- **In one sentence:** turn the PRD's 62 acceptance scenarios into a build plan in which the Gherkin AST never reaches the domain, an unmasked credential never reaches a reporter, and a missing JSON path never crashes a run.

- **Guiding principle:** **make the expectation polymorphic, not conditional.** Every assertion token is a class behind one `Expectation` contract, so adding the twelfth token is a new file rather than an edited branch. The same instinct is applied at three other seams — a new step sentence is a new `StepSentence`, a new output format is a new `IReporter`, and a `Scenario Outline` expands into ordinary `Scenario` entities inside the repository. The next requirement should be an addition everywhere it can be.

---

## 2. Change Scope

| Area                               | Action              | What / Why                                                                                                                                                                  |
| :--------------------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.ts`                      | **Modify**          | Replace the not-implemented action with real composition-root wiring. The CLI surface (arguments, options, exit-code override) already matches PRD §5.1 and stays as it is. |
| `src/shared/exitCode.ts`           | **Reuse unchanged** | Already encodes PRD §5.4. Consumed by `RunSpecApplication` and `RunSpecCommand`.                                                                                            |
| `src/domain/`                      | **Add**             | `entity/`, `vo/`, `dto/`, `service/`, `interface/` — the whole core.                                                                                                        |
| `src/application/`                 | **Add**             | `RunSpecApplication`, the single use case.                                                                                                                                  |
| `src/controller/`                  | **Add**             | `RunSpecCommand` plus its `RunSpecRequest` type.                                                                                                                            |
| `src/infrastructure/gherkin/`      | **Add**             | `FeatureSpecRepository` — glob expansion, file reading, Gherkin AST walking.                                                                                                |
| `src/infrastructure/http/`         | **Add**             | `ApiRequestProxy` — `fetch`, timeout, response-body classification.                                                                                                         |
| `src/infrastructure/report/`       | **Add**             | `ConsoleReporter`, `JsonReporter`.                                                                                                                                          |
| Toolchain config                   | **Not touched**     | ESLint, Prettier, Husky, Vitest, `tsconfig.json` are settled and green.                                                                                                     |
| Persistence                        | **Not touched**     | The tool has no database and gains none (PRD Tech Stack).                                                                                                                   |
| Parallel execution                 | **Not touched**     | Serial execution is a deliberate exclusion (BRIEF §4.2); introducing concurrency here would make output ordering non-deterministic for no current benefit.                  |
| Variable capture between scenarios | **Not touched**     | Excluded from the first version (BRIEF §4.2). The design keeps `Scenario` free of shared state so this stays addable later.                                                 |

---

## 3. New Classes / Modules

### 3.1 Domain — `entity/`

| Name                  | Kind                    | Responsibility (purpose)                                                                                             | Collaborators                                                                           | Satisfies                                   |
| :-------------------- | :---------------------- | :------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- | :------------------------------------------ |
| `FeatureSpec`         | Entity (aggregate)      | Hold one `.feature` file's identity and its ordered scenarios                                                        | `Scenario`                                                                              | AC-P1, AC-E8                                |
| `Scenario`            | Entity (aggregate root) | Assemble this call's `apiRequest`; verify one `apiCallOutcome` and produce every `assertionResult`                   | `RoutingPath`, `RequestBody`, `RequestHeaders`, `FieldAssertion`, `StatusCodeAssertion` | AC-R12, AC-V16, AC-V18, AC-E4, AC-E5, AC-E7 |
| `StepSentence`        | Entity (strategy)       | Recognise one built-in sentence form and yield the scenario part it declares                                         | `RequestBody`, `RoutingPath`, `FieldAssertion`                                          | AC-P2–P6, AC-P11                            |
| `RoutingPath`         | Entity                  | Own everything about the target address: placeholder correspondence, substitution, base-URL joining, query appending | `ValueLiteral`                                                                          | AC-R8–R11, AC-R13, AC-R14                   |
| `RequestBody`         | Entity                  | Assemble a nested JSON body from field/value rows                                                                    | `FieldPath`, `ValueLiteral`                                                             | AC-R1–R3, AC-R7                             |
| `FieldPath`           | Entity                  | Own the path syntax: parse it, resolve a value out of a body, assign a value into one                                | —                                                                                       | AC-R2, AC-R3, AC-V4–V7, AC-V17              |
| `ValueLiteral`        | Entity                  | Interpret raw table text into a typed JSON value under PRD §4.6                                                      | —                                                                                       | AC-R4–R6                                    |
| `FieldAssertion`      | Entity                  | Pair one `fieldPath` with one `Expectation` and verify it against a `responseBody`                                   | `FieldPath`, `Expectation`                                                              | AC-V2, AC-V6, AC-V16, AC-E3, AC-E6          |
| `StatusCodeAssertion` | Entity                  | Verify the response envelope, independently of the body                                                              | —                                                                                       | AC-V1                                       |
| `RequestHeaders`      | Entity                  | Hold the headers applied to every request, and produce their masked form for reporting                               | —                                                                                       | AC-R15, AC-O6                               |

### 3.2 Domain — `entity/` — the `Expectation` family

`Expectation` is the abstract seam. One subtype per decision; `FieldAssertion` never branches on token kind.

| Name                  | Responsibility                                                                                                                          | Satisfies    |
| :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- | :----------- |
| `Expectation`         | Abstract: verify a `pathResolution` and return whether it holds, with expected and actual for reporting                                 | —            |
| `LiteralExpectation`  | Strict equality against an interpreted literal (deep equality for arrays and objects)                                                   | AC-V2, AC-V3 |
| `ExistsExpectation`   | The path resolved and the value is not `undefined`; `null` counts as existing                                                           | AC-V8, AC-V9 |
| `AbsentExpectation`   | The path did not resolve                                                                                                                | AC-V10       |
| `NotEmptyExpectation` | A non-empty string, array, or object                                                                                                    | AC-V11       |
| `TypeExpectation`     | One decision parameterised by the target JSON type, covering `@isString`, `@isNumber`, `@isBoolean`, `@isArray`, `@isObject`, `@isNull` | AC-V12       |
| `LengthExpectation`   | Array or string length equals `n`                                                                                                       | AC-V13       |
| `ContainsExpectation` | Array membership or string substring                                                                                                    | AC-V14       |

> `TypeExpectation` deliberately collapses six tokens into one class: they share a single reason to change (what "type" means for a JSON value). The other seven do not.

### 3.2b Collaborator families required by the extraction rule

**A method whose only callers are its own class must be extracted** (CLAUDE.md). Applied to this design, four components would otherwise have hidden internal steps; each instead delegates to a family of small classes with one public method apiece. This also removes internal branching, so each family is an add-only seam in its own right.

| Family             | Members                                                                                                           | Replaces what would have been                                                                             | Serves                     |
| :----------------- | :---------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :------------------------- |
| `ValueLiteralRule` | `BooleanLiteralRule`, `NullLiteralRule`, `NumberLiteralRule`, `QuotedStringLiteralRule`, `PlainStringLiteralRule` | A chain of internal "is it a boolean? is it a number?" checks inside `ValueLiteral`                       | AC-R4–R6                   |
| `FieldPathSegment` | `ObjectKeySegment`, `ArrayIndexSegment`                                                                           | Internal branching in `FieldPath` over "is this segment a key or an index" during both resolve and assign | AC-R2, AC-R3, AC-V4–V7     |
| `FieldPathReader`  | — (one class)                                                                                                     | An internal path-parsing step inside `FieldPath`                                                          | AC-V17, path syntax errors |
| `RequestUrl`       | — (one class)                                                                                                     | Internal base-URL joining and query appending inside `RoutingPath`                                        | AC-R8, AC-R13, AC-R14      |

`ValueLiteralRule` ordering is significant and mirrors PRD §4.6 exactly: the rules are consulted in the order the specification lists them, which makes the written rule and the executed rule the same artefact.

`RoutingPath` keeps placeholder correspondence and substitution (AC-R9–R11); `RequestUrl` owns address assembly. `Scenario`, as the aggregate, coordinates the two — an aggregate directing its own parts is not a caller sequencing another module's internals.

### 3.3 Domain — `vo/`

| Name                     | Purpose                                                                                                                                                                  |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jsonValue`              | The recursive union representing any parsed JSON. **Mandatory**, because `any` and `unknown` are both banned; every module touching a response body is typed through it. |
| `apiRequest`             | Method, resolved URL, headers, and body actually sent                                                                                                                    |
| `apiResponse`            | Status code and `responseBody`, plus `durationMilliseconds`                                                                                                              |
| `responseBody`           | Discriminated union: `jsonBody` \| `emptyBody` \| `nonJsonBody` (carrying the raw text). Makes AC-E3–E6 typed states rather than crashes.                                |
| `apiCallOutcome`         | Discriminated union: `responded` \| `timedOut` \| `connectionFailed`. Failures are data, not exceptions.                                                                 |
| `pathResolution`         | Discriminated union: `resolved` (with value) \| `notFound`. Distinguishing these is what makes AC-V9 and AC-V6 both correct.                                             |
| `assertionResult`        | Passed or not, expected, actual, and `failureReason`                                                                                                                     |
| `specificationProblem`   | File path, line number, scenario name, and message — the located parse error of AC-P2                                                                                    |
| `featureSpecLoadOutcome` | Either the loaded `FeatureSpec` entities or a collection of `specificationProblem`                                                                                       |

### 3.4 Domain — `dto/`, `service/`, `interface/`

| Name                                                                                                      | Kind      | Responsibility                                                                       | Satisfies            |
| :-------------------------------------------------------------------------------------------------------- | :-------- | :----------------------------------------------------------------------------------- | :------------------- |
| `SpecRunResultDto` (+ `FeatureSpecResultDto`, `ScenarioResultDto`, `AssertionResultDto`, `RunSummaryDto`) | DTO       | The only shape crossing out of the domain. Headers inside it are **already masked**. | AC-O1, AC-O6, AC-O7  |
| `SpecExecutionService`                                                                                    | Service   | Run every scenario of every feature spec against the proxy and return DTOs           | AC-E7, AC-E8, AC-V18 |
| `IFeatureSpecRepository`                                                                                  | Interface | `loadAll(patterns) → featureSpecLoadOutcome`                                         | AC-P1–P12            |
| `IApiRequestProxy`                                                                                        | Interface | `send(apiRequest, timeoutMilliseconds) → apiCallOutcome`                             | AC-E1–E6             |
| `IReporter`                                                                                               | Interface | `report(specRunResultDto) → Promise<void>`                                           | AC-O1–O9             |

### 3.5 Application, Controller, Infrastructure

| Name                    | Kind        | Responsibility                                                                                                                           | Collaborators                                                  | Satisfies              |
| :---------------------- | :---------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- | :--------------------- |
| `RunSpecApplication`    | Application | The single use case: load specs, stop on any parse problem, otherwise execute, report through every reporter, and return the exit code   | `IFeatureSpecRepository`, `SpecExecutionService`, `IReporter`  | AC-P10, AC-O2, AC-O8   |
| `RunSpecCommand`        | Command     | Translate argv into `RunSpecRequest`, invoke the application, set `process.exitCode`                                                     | `RunSpecApplication`                                           | AC-O2                  |
| `FeatureSpecRepository` | Repository  | Expand globs, read files, walk the Gherkin AST, delegate sentence recognition to `StepSentence`, and return entities or located problems | `@cucumber/gherkin`, `Bun.Glob`, `FeatureSpec`, `StepSentence` | AC-P1–P12, AC-V15      |
| `ApiRequestProxy`       | Proxy       | Perform the call with a timeout and classify the body into a `responseBody`                                                              | `fetch`, `AbortSignal.timeout`                                 | AC-E1–E6               |
| `ConsoleReporter`       | Reporter    | Render a result set for humans: per-scenario marks, failure dumps, totals, colour only on a TTY                                          | `picocolors`                                                   | AC-O1, AC-O3–O5, AC-O9 |
| `JsonReporter`          | Reporter    | Write the structured report of PRD §7.2                                                                                                  | —                                                              | AC-O7, AC-O8           |

---

## 4. Modified Components

| Component                | Current role                                                                                                      | Change needed                                                                                                                                                                                                              |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.ts`            | Composition-root scaffold; defines the CLI surface and an exit-code override; its action writes "not implemented" | Construct `FeatureSpecRepository`, `ApiRequestProxy`, `SpecExecutionService`, the reporters, and `RunSpecApplication`, then hand them to `RunSpecCommand`. The option surface and `exitOverride` behaviour stay unchanged. |
| `src/shared/exitCode.ts` | Exit-code constants from PRD §5.4                                                                                 | None. Consumed as-is.                                                                                                                                                                                                      |

### 4.1 Documentation that must be updated alongside implementation

This design deliberately refines two statements in already-written documents. Code and documentation must not drift, so these edits land with the first commit that implements the affected area:

| Document                          | Statement today                                                            | Required change                                                                                               |
| :-------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| `PRD.md` §8.2, §8.4 · `CLAUDE.md` | "the decision logic for every kind of assertion lives on `FieldAssertion`" | `FieldAssertion` **delegates** to a polymorphic `Expectation`; the decision lives on the expectation subtype  |
| `PRD.md` §8.4 · `CLAUDE.md`       | "matching and translating step sentences is infrastructure"                | Walking the **Gherkin AST** is infrastructure; the **sentence grammar** is domain and lives in `StepSentence` |
| `UL-MAP.md` §8                    | Role table                                                                 | No change — `StepSentence` and `Expectation` are entities, not new roles                                      |

---

## 5. Component Relationships

```mermaid
flowchart TD
    Argv["CLI argv"] --> Cmd["RunSpecCommand"]
    Cmd --> App["RunSpecApplication"]

    App -->|"loadAll(patterns)"| RepoI{{"IFeatureSpecRepository"}}
    App -->|"execute(...)"| Svc["SpecExecutionService"]
    App -->|"report(dto)"| RepI{{"IReporter"}}

    RepoI -.implemented by.-> Repo["FeatureSpecRepository"]
    RepI -.implemented by.-> Console["ConsoleReporter"]
    RepI -.implemented by.-> Json["JsonReporter"]

    Repo --> Gherkin["@cucumber/gherkin AST"]
    Repo --> Step["StepSentence"]
    Step --> Spec["FeatureSpec / Scenario"]

    Svc --> Spec
    Svc -->|"send(apiRequest)"| ProxyI{{"IApiRequestProxy"}}
    ProxyI -.implemented by.-> Proxy["ApiRequestProxy"]

    Spec --> Route["RoutingPath"]
    Spec --> Body["RequestBody"]
    Spec --> Headers["RequestHeaders"]
    Spec --> Status["StatusCodeAssertion"]
    Spec --> Field["FieldAssertion"]

    Body --> Path["FieldPath"]
    Body --> Literal["ValueLiteral"]
    Field --> Path
    Field --> Exp["Expectation"]

    Exp --> ExpKinds["LiteralExpectation · ExistsExpectation · AbsentExpectation · NotEmptyExpectation · TypeExpectation · LengthExpectation · ContainsExpectation"]

    Svc -->|"masked headers only"| Dto["SpecRunResultDto"]
    Dto --> RepI
```

**The two boundaries worth reading twice:**

- `Repo → Step → Spec`: the Gherkin AST stops at `FeatureSpecRepository`. Nothing downstream knows the parser exists.
- `Svc → Dto → RepI`: `RequestHeaders.masked()` runs during entity-to-DTO conversion, so no reporter ever holds a real credential.

---

## 6. Extensibility & Handoff Notes

- **Most likely next requirement:** `Scenario Outline` / `Examples` — parameterised scenarios (BRIEF §8, item 1).

- **Where it lands:** entirely inside `FeatureSpecRepository`. An outline with N example rows expands into N ordinary `Scenario` entities before the domain sees anything. **No domain class changes, and no test of a domain class changes.** This is the single strongest property of the design: the repository is the only component that knows how many scenarios a file produced.

- **How to add it:** in `FeatureSpecRepository`, branch on the AST node kind, substitute each `<placeholder>` in the step text and data tables per example row, then build one `Scenario` per row with a name derived from the row. Delete the "unsupported" problem currently raised for AC-P7.

- **The other three seams, and the add-only path for each:**

  | Next requirement                               | Seam              | Add-only path                                                                                                    |
  | :--------------------------------------------- | :---------------- | :--------------------------------------------------------------------------------------------------------------- |
  | A new assertion token (`@isEmail`, `@matches`) | `Expectation`     | Add a subtype; register it in the token table `StepSentence` reads. Do **not** edit an existing subtype.         |
  | JUnit XML output (BRIEF §8, item 5)            | `IReporter`       | Add `JunitXmlReporter`; register it in `main.ts`. `RunSpecApplication` already loops over a reporter collection. |
  | A new step sentence                            | `StepSentence`    | Add a sentence subtype; the repository walks whatever is registered.                                             |
  | Strict comparison mode (BRIEF §8, item 3)      | `Scenario.verify` | Add a comparison mode carried on `Scenario`; partial stays the default.                                          |

- **Patterns applied & why:**
  - **Strategy** (`Expectation`, `StepSentence`) — tied to the two axes that actually change: the token set and the sentence set. Both are enumerated in PRD ch.4, which is exactly the chapter most likely to grow.
  - **Discriminated unions over exceptions** (`apiCallOutcome`, `responseBody`, `pathResolution`, `featureSpecLoadOutcome`) — every failure the PRD names is a state the type system forces callers to handle. AC-E1, AC-E2, AC-E6 and AC-V6 are then unmissable rather than remembered.
  - **Aggregate** (`Scenario`) — one entity owns one call end to end, which is what keeps scenarios independent and makes AC-E7 trivial.

- **Do not hardcode:**
  - The **credential header name list** — it lives on `RequestHeaders` and will grow.
  - The **timeout** — always threaded from `RunSpecRequest`; never a literal in the proxy.
  - The **500-character truncation** of a non-JSON body (AC-E3) — a named constant, not a magic number at the call site.
  - The **assertion token table** — one registry consulted by `StepSentence`, never an inline `switch`.
  - **Colour** — decided once from TTY detection (AC-O9), never re-checked per line.

- **Known debt / deferred:**
  - **Serial execution** is hardcoded in `SpecExecutionService`. Revisit when a real suite crosses roughly a minute of wall time. The signal is a user asking for `--parallel`; the change is contained to that service because scenarios share no state by construction.
  - **No clock abstraction.** `durationMilliseconds` is measured inside `ApiRequestProxy` and travels on `apiResponse`, so the domain never reads a clock and tests never need to fake one. Revisit only if a scenario ever needs wall-clock time for its own logic.
  - **`ValueLiteral` is shared by request and response.** This is intentional (one interpretation rule, PRD §4.6). If the two ever need to diverge, that is a specification change first — do not fork the class quietly.

---

## 7. Traceability

Every PRD §9 acceptance scenario maps to at least one component.

### 7.1 Parsing

| PRD Scenario                        | Fulfilled by                                                              |
| :---------------------------------- | :------------------------------------------------------------------------ |
| AC-P1 valid file, several scenarios | `FeatureSpecRepository` → `FeatureSpec` + `Scenario`                      |
| AC-P2 unrecognised sentence         | `StepSentence` (no match) → `specificationProblem`                        |
| AC-P3 no Given                      | `Scenario` construction invariant, reported by `FeatureSpecRepository`    |
| AC-P4 two Givens                    | `Scenario` construction invariant                                         |
| AC-P5 no Then                       | `Scenario` construction invariant                                         |
| AC-P6 steps out of order            | `Scenario` construction invariant                                         |
| AC-P7 `Scenario Outline`            | `FeatureSpecRepository` (AST node kind)                                   |
| AC-P8 `Background`                  | `FeatureSpecRepository` (AST node kind)                                   |
| AC-P9 tag ignored                   | `FeatureSpecRepository` (AST walk skips tags)                             |
| AC-P10 one file fails, nothing sent | `RunSpecApplication` (load-all before execute) + `featureSpecLoadOutcome` |
| AC-P11 wrong table headings         | `StepSentence` (heading validation)                                       |
| AC-P12 glob matched nothing         | `FeatureSpecRepository` → `RunSpecApplication` exit `2`                   |

### 7.2 Request assembly

| PRD Scenario                       | Fulfilled by                                   |
| :--------------------------------- | :--------------------------------------------- |
| AC-R1 flat body                    | `RequestBody` + `FieldPath.assignInto`         |
| AC-R2 nested dot path              | `FieldPath.assignInto`                         |
| AC-R3 array index                  | `FieldPath.assignInto`                         |
| AC-R4 `123` → number               | `ValueLiteral`                                 |
| AC-R5 `"123"` → string             | `ValueLiteral`                                 |
| AC-R6 `true` / `null` / blank      | `ValueLiteral`                                 |
| AC-R7 `@exists` in a request body  | `RequestBody` rejects → `specificationProblem` |
| AC-R8 query parameters             | `RoutingPath`                                  |
| AC-R9 path parameters              | `RoutingPath`                                  |
| AC-R10 placeholder without a value | `RoutingPath` invariant (parse time)           |
| AC-R11 parameter absent from path  | `RoutingPath` invariant (parse time)           |
| AC-R12 GET with no When            | `Scenario.buildApiRequest`                     |
| AC-R13 duplicate slash             | `RoutingPath`                                  |
| AC-R14 base URL sub-path preserved | `RoutingPath`                                  |
| AC-R15 several `--header` options  | `RequestHeaders`                               |

### 7.3 Verification

| PRD Scenario                        | Fulfilled by                                                        |
| :---------------------------------- | :------------------------------------------------------------------ |
| AC-V1 status code                   | `StatusCodeAssertion`                                               |
| AC-V2 exact value match             | `LiteralExpectation`                                                |
| AC-V3 type mismatch fails           | `LiteralExpectation` (strict equality)                              |
| AC-V4 nested path                   | `FieldPath.resolve`                                                 |
| AC-V5 array index path              | `FieldPath.resolve`                                                 |
| AC-V6 path does not exist           | `FieldPath.resolve` → `pathResolution.notFound` → `FieldAssertion`  |
| AC-V7 index out of range            | `FieldPath.resolve` → `pathResolution.notFound`                     |
| AC-V8 `@exists`                     | `ExistsExpectation`                                                 |
| AC-V9 `@exists` on `null` passes    | `ExistsExpectation` + `pathResolution` distinction                  |
| AC-V10 `@absent`                    | `AbsentExpectation`                                                 |
| AC-V11 `@notEmpty`                  | `NotEmptyExpectation`                                               |
| AC-V12 six type tokens              | `TypeExpectation`                                                   |
| AC-V13 `@length(n)`                 | `LengthExpectation`                                                 |
| AC-V14 `@contains(v)`               | `ContainsExpectation`                                               |
| AC-V15 unknown token                | `StepSentence` token registry (parse time) → `specificationProblem` |
| AC-V16 extra response fields pass   | `Scenario.verify` (only declared `FieldAssertion` objects run)      |
| AC-V17 empty path verifies the root | `FieldPath.resolve`                                                 |
| AC-V18 every assertion still runs   | `Scenario.verify` (collects, never short-circuits)                  |

### 7.4 Execution and robustness

| PRD Scenario                               | Fulfilled by                                                       |
| :----------------------------------------- | :----------------------------------------------------------------- |
| AC-E1 timeout                              | `ApiRequestProxy` → `apiCallOutcome.timedOut` → `Scenario`         |
| AC-E2 connection refused                   | `ApiRequestProxy` → `apiCallOutcome.connectionFailed` → `Scenario` |
| AC-E3 HTML body with field assertions      | `responseBody.nonJsonBody` → `FieldAssertion`                      |
| AC-E4 HTML body, status code only          | `Scenario.verify` (no field assertion consults the body)           |
| AC-E5 204 empty body, status code only     | `Scenario.verify`                                                  |
| AC-E6 204 empty body with field assertions | `responseBody.emptyBody` → `FieldAssertion`                        |
| AC-E7 run continues after a failure        | `SpecExecutionService`                                             |
| AC-E8 lexicographic then file order        | `FeatureSpecRepository` (glob ordering) + `SpecExecutionService`   |

### 7.5 Output

| PRD Scenario                            | Fulfilled by                                                 |
| :-------------------------------------- | :----------------------------------------------------------- |
| AC-O1 exit `0` and totals               | `RunSpecApplication` + `RunSummaryDto` + `ConsoleReporter`   |
| AC-O2 exit `1` on failure               | `RunSpecApplication`                                         |
| AC-O3 failing scenario dumped           | `ConsoleReporter`                                            |
| AC-O4 passing scenario not dumped       | `ConsoleReporter`                                            |
| AC-O5 `--verbose` dumps passing too     | `ConsoleReporter`                                            |
| AC-O6 credential masked in both outputs | `RequestHeaders.masked()` at the entity-to-DTO boundary      |
| AC-O7 JSON report written               | `JsonReporter`                                               |
| AC-O8 report written even on failure    | `RunSpecApplication` (report before returning the exit code) |
| AC-O9 no ANSI in a non-TTY              | `ConsoleReporter`                                            |

---

## 8. Risks & Open Decisions

### 8.1 Risks and accepted trade-offs

| Risk / trade-off                                                                                                       | Why it is accepted                                                                                                                                                                                                                                                                                                                                                                   |
| :--------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`FeatureSpecRepository` is the largest single component** — glob, file reading, AST walking, and problem collection. | Its responsibility is one sentence: turn paths into feature specs or located problems. Callers make one call and see none of it. Sentence grammar has already been moved out to `StepSentence`, which is the part that will actually grow.                                                                                                                                           |
| **Nine entities plus eight expectation subtypes is a lot of classes for one CLI.**                                     | Each has a distinct reason to change, checked against the merge rule. The alternative — a `Scenario` that parses paths, interprets literals, and branches over eleven tokens — is the exact shape that makes the twelfth token expensive.                                                                                                                                            |
| **The extraction rule (§3.2b) raises the class count further** — every internal step becomes a collaborator.           | It is an explicit project constraint, and it converts what would have been private branching into named, individually testable seams. The cost is more files; the benefit is that no behaviour is reachable only through another class's internals. Note the tension with deep-module advice, which tolerates hiding steps privately: where the two disagree, the project rule wins. |
| **The scope-of-use half of the extraction rule cannot be linted.**                                                     | Detecting "this public method is only ever called by its own class" needs whole-program analysis beyond `no-restricted-syntax`. ESLint blocks the syntactic subset (`private` methods, all statics); the rest is a design obligation checked in review.                                                                                                                              |
| **`jsonValue` recursion adds friction** at every body-touching call site.                                              | Forced by the ban on `any` and `unknown`, and it is what turns AC-V6 and AC-E3 into compile-time-visible states rather than runtime surprises.                                                                                                                                                                                                                                       |
| **`StepSentence` moving into the domain contradicts the PRD as written.**                                              | Recorded in §4.1 as a required documentation edit rather than left as silent drift. The grammar is the product contract (PRD ch.4), so the domain is its correct home.                                                                                                                                                                                                               |
| **Masking at the DTO boundary means the DTO cannot be reused for retrying a request.**                                 | Retrying is not a requirement. Structurally preventing credential leakage into CI logs is worth more than a hypothetical reuse.                                                                                                                                                                                                                                                      |

### 8.2 Open decisions for `/tdd`

| Decision                                                                           | Note                                                                                                                                                                                                     |
| :--------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whether `StepSentence` is one class per sentence or one class holding a registry   | Either satisfies the seam. Prefer one class per sentence if the six sentences diverge in validation; prefer a registry if they stay uniform. Decide when the second sentence is implemented, not before. |
| The exact `specificationProblem` message wording                                   | PRD §6 fixes the required content (file, line, scenario, closest valid sentence). Exact strings are asserted by the repository tests and become the product surface — write the test first.              |
| Whether `RunSpecApplication` receives a reporter collection or two named reporters | A collection is preferred (it makes the JUnit XML addition registration-only), but confirm once `--output` conditional construction is wired.                                                            |
| `TypeExpectation` parameterisation shape                                           | A JSON type discriminator versus one subtype per type. Start with the discriminator; split only if a type gains its own rule.                                                                            |

---

**Next:** run `/tdd` to implement against this design. Suggested order — innermost first, one TDD cycle per commit: `ValueLiteral` → `FieldPath` → `Expectation` family → `FieldAssertion` / `StatusCodeAssertion` → `RoutingPath` → `RequestBody` → `RequestHeaders` → `Scenario` → `StepSentence` → `SpecExecutionService` → `FeatureSpecRepository` → `ApiRequestProxy` → reporters → `RunSpecApplication` → `RunSpecCommand` → `main.ts` wiring.
