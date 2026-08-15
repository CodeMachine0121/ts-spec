# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**ts-spec** — a **CLI tool** that reads standard Gherkin `.feature` files, follows their Given-When-Then steps to call an API, and verifies the response **status code** and **body fields**. The core value: **an API's specification document is itself the executable verification** — one feature file is simultaneously the human-readable contract and the machine-run test, and it cannot rot, because it can fail.

**The key difference from Cucumber**: Cucumber requires a **step definition** — glue code — for every sentence. ts-spec ships **a fixed set of built-in English step sentences, so users write no step definitions at all**. Install it, write a `.feature` file, run it; there is no glue layer in between. The cost is that sentences cannot be freely extended. **This is a deliberate trade: constrained sentences in exchange for zero glue.** Any proposal to let users define their own steps is in direct conflict with the reason this tool exists.

First version scope: one scenario is one **independent** API call (no variable passing between scenarios, no shared state). The base URL and headers come from **CLI arguments** (feature files stay environment-neutral, and credentials stay out of version control); the routing path is written in the feature file (the path is part of the API contract). No Scenario Outline, no Background, no authentication orchestration, no parallel execution.

**Verification capabilities**: exact field value comparison, existence / type / non-empty assertions, array and partial comparison, and status code. **Partial comparison semantics** — only the paths listed in the table are verified; an unlisted extra field in the response is not a failure.

This project follows **Spec-Driven Development (SDD)**. Read these authoritative documents before starting work:

- `.sdd/2026-08-14-ts-spec-cli/PRD.md` — requirements, user stories, **built-in step sentences and verification semantics (chapter 4)**, CLI interface (chapter 5), and acceptance scenarios (chapter 9). The single source of truth for implementation.
- `.sdd/UL-MAP.md` — the ubiquitous language map. **Every entity, action, and identifier is named according to this document**; inventing synonyms is forbidden.
- `.sdd/2026-08-14-ts-spec-cli/BRIEF.md` — the requirements agreement, the reasoning behind trade-offs, and explicit exclusions.

> When business logic changes or a feature is added, the corresponding SDD documents (especially UL-MAP and PRD chapter 4) must be updated in the same commit. Code and documentation must not drift. **Add new features as a new `.sdd/{date}-{feature-slug}/` folder**, mirroring the existing slice; do not retroactively edit an old slice's PRD.

> **All project documentation is written in English** — SDD documents, this file, README files, and code comments alike.

## Tech Stack

| Concern          | Choice                                                           | Role / notes                                                                                                                                                                                                                                                                                                                                                                                         |
| :--------------- | :--------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language         | **TypeScript**                                                   | Whole project, type-checked against TypeScript 7 semantics via `tsgo`; `any` and `unknown` are forbidden (see Conventions)                                                                                                                                                                                                                                                                           |
| Compiler / types | **`@typescript/native-preview` (`tsgo`, the Go implementation)** | Type checking always goes through `tsgo` (`bun run typecheck`). **`typescript@5` is also installed, but only because `typescript-eslint` requires it** — it hard-refuses TypeScript 7 (see [issue #10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940)). Do not typecheck with `tsc`; when typescript-eslint supports TS 7, drop `typescript@5` and switch to `typescript@7` |
| Runtime          | **Bun**                                                          | CLI runtime; package management, testing, and execution all use Bun                                                                                                                                                                                                                                                                                                                                  |
| CLI arguments    | **`commander`**                                                  | argv parsing plus `--help` and `--version`; visible only in the `Command` layer                                                                                                                                                                                                                                                                                                                      |
| Feature parsing  | **`@cucumber/gherkin`**                                          | Gherkin AST parsing. **The AST types are visible only to `FeatureSpecRepository`** and never reach the domain; matching and translating step sentences happens inside the repository                                                                                                                                                                                                                 |
| File discovery   | **`glob` from `node:fs/promises` (built in)**                    | Glob expansion for feature files; no additional glob package. **Not `Bun.Glob`**: the shipped CLI is `dist/main.js` built with `--target node` and run under Node, where `Bun.Glob` does not exist. The Node built-in runs under both Bun and Node                                                                                                                                                   |
| HTTP             | **Native `fetch` + `AbortSignal.timeout` (built into Bun)**      | Performs API requests; the interface is `IApiRequestProxy` (domain) and the implementation is `ApiRequestProxy` (infrastructure). **No axios or similar HTTP client**                                                                                                                                                                                                                                |
| Terminal output  | **`picocolors`**                                                 | ANSI colour, disabled automatically in non-TTY environments. Visible only inside `ConsoleReporter`                                                                                                                                                                                                                                                                                                   |
| Database         | **None**                                                         | This tool has no persistence needs; results go to the terminal and a JSON report file                                                                                                                                                                                                                                                                                                                |
| Testing          | **Vitest**                                                       | Unit tests drive assertion rules and execution orchestration (TDD)                                                                                                                                                                                                                                                                                                                                   |
| Code quality     | **ESLint** + **Prettier** + **Husky**                            | pre-commit enforces lint and type check                                                                                                                                                                                                                                                                                                                                                              |
| Delivery         | **CLI (a single command)**                                       | First version; npm publication is undecided and a local `bun link` suffices                                                                                                                                                                                                                                                                                                                          |

> **No database, no GUI, no web frontend.** The only external I/O is reading `.feature` files, sending HTTP requests, and writing to the terminal and a JSON report file.

## Architecture — Clean / Onion Architecture

**Dependencies always point inward to the domain; the domain depends on nobody.**

```
   CLI argv ──▶ Command ───▶ Application ───▶ Domain ◀─── Infrastructure
   (user)       (commander)   (use cases)      (core)      (Repository/Proxy/Reporter)
                                                 ▲
                                src/domain/interface/ holds every outbound interface, one per file
```

- **Domain (core)**: entities, value objects, domain computation, **domain services**, and **every outbound interface** (all in `src/domain/interface/`, one per file). **The domain imports no other layer** — it knows nothing of the Gherkin AST, fetch, ANSI codes, the file system, or commander.
- **Application** depends on the domain: it orchestrates use cases through **domain services** and receives **DTOs** (it never touches entities).
- **Command** depends on the application: it handles **CLI argument parsing and invocation only** (turning argv into a `Request` type, handing the DTO to a reporter, deciding the exit code). **It contains no business logic.**
- **Infrastructure** (the implementations of Repository / Proxy / Reporter) depends on the domain: it implements the interfaces in `domain/interface/` (DIP — details depend on abstractions).
- Concrete implementations are injected at the composition root (`src/main.ts`).

> **`Controller` is called `Command` in this project**: the entry point is a CLI rather than HTTP or IPC, and `Command` is the correct CLI vocabulary. The responsibility is identical to a controller's — request and response translation only, with no business logic.

### Domain internals

The domain is divided by **kind** into these five folders only — no `parser`, `http`, `assertion`, or `report` concept folders:

- `entity/` — rich entities (`class`, with behaviour). **Entities are never returned to the application.**
  - `FeatureSpec`, `Scenario`, `FieldAssertion`, `FieldPath`
- `vo/` — value objects (immutable pure data, no behaviour, `type`): `apiRequest`, `apiResponse`, `assertionResult`
- `dto/` — domain DTOs: the domain's **only return shape** to the application (one extra conversion so entities never leak): `ScenarioResultDto`, `FeatureSpecResultDto`, `SpecRunResultDto`
- `service/` — **domain services**: the application's only entry point. They obtain entities through the repository and proxy interfaces in `interface/`, run the computation, and **convert entities into DTOs** before returning. Named `XxxService`, **one service class per file**.
- `interface/` — repository and proxy interfaces, one per file: `iFeatureSpecRepository.ts`, `iApiRequestProxy.ts`, `iReporter.ts`
- **Computation lives on entity methods** (Rich Domain Model, "Tell, Don't Ask"): a service obtains an entity and calls its methods. "Assemble this scenario's request", "resolve this field path", and "does this assertion hold" are instance methods on `Scenario`, `FieldPath`, and `FieldAssertion`. **Helper classes and loose computation functions are forbidden (a code smell).** Only computation spanning several entities belongs in a domain service.

**Call chain**: `CLI argv → Command → Application → DomainService → repository/proxy interfaces (implemented in infrastructure) → entity → service converts to DTO → returns DTO → Application hands it to a Reporter`. The application never touches an entity. Main flow: `SpecExecutionService` (read feature specs → assemble each scenario's request → call `IApiRequestProxy` → let the entity verify itself → convert to DTOs).

**The critical split**: **matching and translating step sentences is infrastructure** (`FeatureSpecRepository` turns the Gherkin AST into entities); **deciding whether an assertion holds is domain** (`FieldAssertion.verify`). The former is format parsing, the latter is a domain rule. Replacing the Gherkin parser must not affect core logic.

> **The word "port" is not used**, as a term or as a folder. Outbound contracts are called interfaces and live in `src/domain/interface/`.

## Engineering Conventions (mandatory)

- **Always use full words; abbreviations are forbidden.** For example `maximumRetryCount`, `targetFieldPath`, `assertionToken`, `expectedStatusCode` — never `maxRetry`, `fp` for a field path, an ambiguous `token`, or `expStatus`. Identifiers use full-word camelCase.
- **Each layer's roles are named with a fixed suffix, and these are the only roles** (no `Handler`, `Manager`, or other role words unless a pattern is deliberately introduced):

  | Role            | Suffix        | Layer          | Instances in this project         |
  | :-------------- | :------------ | :------------- | :-------------------------------- |
  | CLI entry point | `Command`     | controller     | `RunSpecCommand`                  |
  | Application     | `Application` | application    | `RunSpecApplication`              |
  | Domain service  | `Service`     | domain         | `SpecExecutionService`            |
  | Repository      | `Repository`  | infrastructure | `FeatureSpecRepository`           |
  | Proxy           | `Proxy`       | infrastructure | `ApiRequestProxy`                 |
  | Reporter        | `Reporter`    | infrastructure | `ConsoleReporter`, `JsonReporter` |

  The `Service` suffix is reserved for orchestration across entities (fetching data, converting to DTOs, multi-entity computation); computation for a single entity belongs on that entity's own methods, not in a service or a helper. The receiving end of a CLI invocation is a `Command` and **must not be called `XxxHandler`**.

  > **`Reporter` is an infrastructure role added for this project**: writing results to a terminal and a file is an infrastructure capability (it knows ANSI codes and the file system), but it is neither persistence (Repository) nor an external API call (Proxy), so it is its own explicit role. **Do not force it into `Client` just to reuse an existing word.**

- **One entity, one repository**: `FeatureSpec` → `FeatureSpecRepository`. All retrieval for that entity lives in its repository; no separate `*Loader` or `*Parser` slice classes.

- **Data object naming** (the domain model has only entities and DTOs):

  | Category                                                                | Rule                                                                       |
  | :---------------------------------------------------------------------- | :------------------------------------------------------------------------- |
  | Entity (a domain object, **`class`, with data and behaviour**)          | Named in domain vocabulary, **no `Dto` suffix**; lives in `domain/entity/` |
  | Domain DTO (the shape a service returns to the application, **`type`**) | `Dto` suffix; lives in `domain/dto/`                                       |
  | The object a Command receives (parsed argv, **`type`**)                 | `Request` suffix; lives beside the controller                              |

  **Entities are `class` (rich, with behaviour); DTOs, Requests, and behaviourless value objects are `type`.** Responses are returned directly with no separate `Response` type. For example `SpecRunResultDto` (returned by a service) and `RunSpecRequest` (parsed CLI arguments).

- **`interface` is only for behavioural contracts** (something implemented by a class or injected as a dependency): `IFeatureSpecRepository`, `IApiRequestProxy`, `IReporter`. Always an `I` prefix, **always in `src/domain/interface/`, one interface per file (an absolute rule)**. **No `interface` may be declared inside an implementation file (a class or function module). The word "port" is not used, as a term or a folder.**
- **Pure data shapes use `type`** (not `interface`, no `I` prefix): DTOs, Requests, and behaviourless value objects such as `apiRequest`, `apiResponse`, and `assertionResult`. **An entity is a `class` with behaviour, not a `type`.**
- **Prefer carrying a fixed data shape through a generic contract** rather than defining a named data interface for it: `IRepository<TEntity>`, `IResult<TData>`.
- **A DTO is the domain's return boundary**: a domain service converts entities into DTOs (`domain/dto/`, a `type` ending in `Dto`) before returning to the application. **Entities must not leak into the application, the command, or a reporter.**
- **External wire and vendor shapes belong to infrastructure**: they live in the outermost layer as a `type`. When an external library ships its own types (the `@cucumber/gherkin` AST, commander's options), **only the outermost layer depends on them** and the domain never touches them.
- **Implementations use the plain role name**: no `I` prefix and **no technology prefix**, in both the class name and the file name. `IFeatureSpecRepository` is implemented by `FeatureSpecRepository` (**not** `GherkinFeatureSpecRepository`); `IApiRequestProxy` is implemented by `ApiRequestProxy` (**not** `FetchApiRequestProxy`).
- **File names must match their primary type or symbol** (strictly):
  - Interface files (in `domain/interface/`) → an `i` prefix in camelCase, one interface per file: `iFeatureSpecRepository.ts`, `iApiRequestProxy.ts`.
  - Implementation files → the plain role name in camelCase: `featureSpecRepository.ts`, `apiRequestProxy.ts`, `consoleReporter.ts`.
  - Function-oriented modules → named after the primary function: `registerRunSpecCommand.ts`.
- **`any` and `unknown` are forbidden in TypeScript.** Always give an explicit type. **This matters most when parsing external JSON responses**: a response body has its own named type and must not be taken in as `unknown` and cast afterwards.
- **Declare-then-assign is forbidden.** A variable is assigned at its declaration (never `let x;` followed by a later assignment).
- **A method whose only callers are its own class must be extracted to a collaborator.** This is a rule about **scope of use, not about the `private` keyword**: if class `A` has methods `a`, `b`, `c`, `d` and `d` is only ever called from `a`, `b`, or `c`, then `d` belongs on another class that `A` collaborates with. Dropping the `private` keyword while keeping the method internal-only is the same violation. Consequently `private` methods and all `static` methods and properties are forbidden outright (ESLint enforces that much; the scope-of-use rule itself cannot be linted and is a design obligation). **Unit tests are exempt.**
- **Prefer a family of small collaborators over internal branching.** When a method would need to branch over kinds — a literal's type, a path segment's shape, an assertion token — each kind becomes its own class with one public method. This is what keeps the extraction rule above from simply producing one bloated helper.
- **Assertion decision logic always lives on the `Expectation` an assertion holds.** Adding a new `assertionToken` means adding an `Expectation` subtype — **not** adding another branch to a `switch`.
- **Field path resolution and assembly always go through the `FieldPath` entity**; string-splitting logic (`split('.')` and the like) must never be scattered through the code. Path syntax is a domain rule, and exactly one place knows it.
- **Counts and indexes are always integers** (array indexes, lengths, timeout milliseconds, exit codes). **Floating point must never be used for counting or indexing.**
- **Secrets never land in a file**: authentication tokens are always supplied through the CLI `--header` option and **never written into a feature file or into version control**. **In both terminal output and the JSON report, any header whose name matches `authorization`, `cookie`, `token`, `secret`, or `api-key` (case-insensitive) has its value masked as `***`** — CI logs are public.
- **Error messages must be locatable**: every parse or verification error states **which file, which line, and which scenario**. This is the key to the tool's usability and may not be omitted.
- Ambiguous vocabulary is pinned down in UL-MAP: the specification described by a `.feature` file is a **`featureSpec`**, a single call and its expectations is a **`scenario`**, the assembled request is an **`apiRequest`**, the response is an **`apiResponse`**, a single field expectation is a **`fieldAssertion`**, a field path is a **`fieldPath`**, and an `@`-prefixed built-in directive is an **`assertionToken`** (not a matcher, validator, or rule).

## Commit Workflow (mandatory)

- **Solo development; commit directly to `main`.** No feature branches, no pull request flow.
- **The Husky pre-commit hook** runs **ESLint** and a **TypeScript type check (`tsgo --noEmit`)**; a failure in either **blocks the commit**.
- ESLint rules must be able to catch violations of the conventions above (no-explicit-any, banning `unknown`, naming, and import-boundary rules preventing the domain from importing other layers), so the constraints are automated rather than remembered.

### Commit granularity

- **Commit once per completed TDD cycle (red → green → refactor).** One cycle is one unit of behaviour — typically one entity method or one rule, such as the decision for a single assertion token. **Several cycles must not accumulate into one commit.**
- **Integrating one application use case (the application plus its interface wiring) is also its own commit.**
- The working tree must be green at commit time: `bun run test`, `bun run lint`, and `bun run typecheck` all pass.

### Commit message specification

- Must follow **Conventional Commits**: `<type>(<scope>): <subject>`, where type is one of `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `build`, `ci`.
- **Always written in English** (subject and body alike). The subject is imperative, lower case, with no trailing period.
- **Never include a test case name, scenario ID, or test case ID** (such as `AC-V3`, `SC-01`, `example 7`, `Rule 2`), and never reference numbering from the SDD documents. A commit message describes **behaviour and intent**, not test numbering.
- Scope uses domain vocabulary (`feature-spec`, `scenario`, `assertion`, `field-path`, `reporter`, `cli`), never a file path.

```
# Good
feat(assertion): support array length and containment checks
test(field-path): cover nested paths and out-of-range array indexes
refactor(scenario): move request assembly onto the scenario entity
fix(reporter): mask credential headers in json report

# Bad
feat: implement AC-V3 and AC-V13          # exposes scenario IDs
feat(assertion): 新增陣列長度斷言            # not English
chore: wip                                 # meaningless, not a behaviour
```

## Commands

Package management and execution always use **Bun**.

- `bun install` — install dependencies
- `bun run dev` — run the CLI in development (for example `bun run dev -- specs/**/*.feature --base-url http://localhost:3000`)
- `bun run build` — bundle the CLI to `dist/` with `bun build` (type checking is a separate step, `bun run typecheck`)
- `bun run lint` / `bun run lint:fix` — ESLint
- `bun run typecheck` — `tsgo --noEmit`
- `bun run format` / `bun run format:check` — Prettier
- `bun run test` — run all unit tests (Vitest)
- `bun run test:watch` — watch mode
- Run a single test file: `bunx vitest run tests/path/to/file.test.ts`

### Local development

```
bun install
bun run test                 # confirm green first
bun run dev -- specs/users.feature --base-url http://localhost:3000
```

**This project has no environment variables, no `.env`, and no configuration file.** Every runtime input (base URL, headers, timeout, report output path) comes from **CLI arguments**. This is deliberate: the complete conditions of every run are explicit in the command itself.

### CLI interface (full specification in PRD chapter 5)

```
ts-spec <patterns...> --base-url <url> [options]

  <patterns...>          one or more feature file paths or globs (required)
  --base-url <url>       API base URL (required)
  --header <"K: V">      a header applied to every request; repeatable
  --timeout <ms>         per-request timeout, default 30000
  --output <file>        additionally write a JSON report file
  --verbose              also dump request and response for passing scenarios
```

**Exit codes**: `0` everything passed | `1` a scenario failed | `2` usage or parse error.

**Parse errors are caught up front, across all files**: every feature file is parsed first, and if any parse error exists, **not a single request is sent** — all errors are listed and the process exits with `2`.

## Layout

`src/` is organised by layer (**there are currently no per-layer `README.md` files**; add them if wanted, but do not assume they exist):

- `src/domain/` (core, **divided by kind into five folders only**): `entity/` (`FeatureSpec`, `Scenario`, `FieldAssertion`, `FieldPath`) · `vo/` (`apiRequest`, `apiResponse`, `assertionResult`) · `dto/` (return DTO `type`s) · `service/` (`SpecExecutionService`, one class per file) · `interface/` (outbound interfaces, one per file)
- `src/application/` (use case orchestration, calling domain services; **no ports folder**): `RunSpecApplication`
- `src/controller/` (CLI command registration and `Request` types): `RunSpecCommand`
- `src/infrastructure/`:
  - `gherkin/` (`FeatureSpecRepository`, the Gherkin AST boundary types, and **the matching and translation of built-in step sentences**)
  - `http/` (`ApiRequestProxy`, performing API requests)
  - `report/` (`ConsoleReporter`, `JsonReporter`)
- `src/shared/` (cross-layer utilities) · `src/main.ts` (composition root — manual DI and CLI startup)

**Tests live in `tests/`** rather than beside the source, mirroring the structure of `src/`. Tests always import the module under test through the **`@/` path alias** (`@/` → `src/`); source files still import each other relatively. The alias is configured in both `tsconfig.json` (`paths`) and `vitest.config.ts` (`resolve.alias`). The `.feature` samples needed by parsing tests (including error cases) live in `testdata/` under `tests/`.

## Testing strategy (mandatory)

- **Entities**: unit tested directly (their rich methods are the core logic — **the decision for every `assertionToken`**, field path resolution and nested assembly, and a scenario's request assembly and verification orchestration). Table-driven, mapping to the acceptance scenarios in PRD chapter 9.
- **Domain services**: **not tested in isolation and never faked or mocked.** They have **no interface** and are injected into the application as **concrete instances**.
- **Application tests**: inject the **real domain service (and therefore the real entities)**, mocking **only the outermost interfaces** (`IFeatureSpecRepository`, `IApiRequestProxy`, `IReporter`, using `vi.fn`). Testing the application therefore also exercises the domain service and the entities — this amplification is deliberate.
- Mocks always target **interfaces** (`vi.fn` plus `mockResolvedValue`); **hand-written fake implementation classes are forbidden**.
- **No real API calls are ever made**: `IApiRequestProxy` always returns a fixed `apiResponse` through `vi.fn`; timeouts and connection failures are simulated with `mockRejectedValue`.
- **The repository's Gherkin parsing is tested separately**: real `.feature` files under `tests/.../testdata/` verify both the parse results and the **content of error messages** (error messages are part of this tool's product surface and must be covered by tests).
