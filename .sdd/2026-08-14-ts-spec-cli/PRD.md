# PRD — ts-spec CLI (Executable API Specifications)

> **This document is the single source of truth for implementation.** For the requirements agreement and the reasoning behind trade-offs, see `BRIEF.md` in this folder. All naming follows `.sdd/UL-MAP.md`.
> When business logic changes, this document must change in the same commit. Code and documentation must not drift.

- **Feature slice**: `2026-08-14-ts-spec-cli`
- **Date**: 2026-08-14

---

## 1. Overview

**ts-spec** is a CLI tool that reads standard Gherkin `.feature` files, follows their Given-When-Then steps to call an API, and verifies the response status code and body fields.

One feature file is simultaneously a **human-readable specification** and a **machine-executed verification**. Users write **no step definitions** — the tool ships a fixed set of built-in step sentences.

## 2. User stories

| ID   | As a                   | I want to                                                                                 | So that                                                                                           |
| :--- | :--------------------- | :---------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| US-1 | Backend engineer       | Describe an endpoint's request and expected response as a Given-When-Then table           | The specification is itself the verification and cannot drift from the implementation             |
| US-2 | Backend engineer       | Run a whole directory of feature files with one command                                   | I can quickly confirm a change did not break an existing contract                                 |
| US-3 | Backend engineer       | Supply the base URL from the CLI                                                          | The same specification runs against local, staging, and production, and stays environment-neutral |
| US-4 | Backend engineer       | Supply headers from the CLI                                                               | Credentials stay out of version control and I can switch between environments                     |
| US-5 | Backend engineer       | Assert only "exists" or "is a number" for unpredictable fields such as ids and timestamps | I do not have to abandon verification of an entire endpoint because of one unpredictable value    |
| US-6 | Backend engineer       | See expected versus actual and the full request and response when something fails         | I can locate the problem without adding logging or opening a debugger                             |
| US-7 | CI                     | Receive a non-zero exit code when any scenario fails                                      | I can block a deployment that violates the specification                                          |
| US-8 | CI / other tooling     | Receive structured JSON results                                                           | I can build my own reporting or notifications on top                                              |
| US-9 | QA / frontend engineer | Understand what an endpoint accepts and returns by reading the feature file alone         | I do not need to read source code or interrupt a backend engineer                                 |

## 3. Terminology

| Term              | Definition                                                                                               |
| :---------------- | :------------------------------------------------------------------------------------------------------- |
| `featureSpec`     | The complete specification described by one `.feature` file, containing several scenarios                |
| `scenario`        | One independent API call and its expected outcome; the atomic unit of execution and reporting            |
| `apiRequest`      | The concrete request assembled from a scenario (method, URL, headers, body)                              |
| `apiResponse`     | The concrete response returned by the API (status code, body, raw body)                                  |
| `fieldAssertion`  | A single expectation about one `fieldPath` in the response body                                          |
| `fieldPath`       | The path locating a field in the response body, such as `data.items[0].name`                             |
| `assertionToken`  | A built-in directive beginning with `@`, such as `@exists` or `@isNumber`                                |
| `assertionResult` | The outcome of one assertion (passed or not, expected value, actual value)                               |
| `scenarioResult`  | The overall outcome of one scenario (passed or not, all assertion results, request and response records) |
| `specRunResult`   | The complete outcome of one CLI invocation (all scenario results plus totals)                            |

> The full ubiquitous language is in `.sdd/UL-MAP.md`.

---

## 4. Built-in step sentences (core specification)

**This chapter is the contractual core of the tool.** Users may only use the sentences below; anything else is a parse error with an explicit explanation.

### 4.1 General rules

- Sentence matching is **case-insensitive**, and leading and trailing whitespace is stripped.
- Following Gherkin convention, `And` and `But` belong to the **preceding** `Given` / `When` / `Then` block.
- A scenario **must have exactly one** Given sentence and **at least one** Then sentence. The When sentence may be omitted (for example a GET with no body).
- Steps must appear in the order Given → When → Then. Any other order is a parse error.

### 4.2 Given — declare the API being called

```gherkin
Given I call <METHOD> <path>
```

- `<METHOD>`: `GET` / `POST` / `PUT` / `PATCH` / `DELETE` (case-insensitive, normalised to upper case).
- `<path>`: a routing path beginning with `/`, optionally containing `{name}` path parameter placeholders.
- A scenario may have only one Given sentence; a second one is a parse error.

```gherkin
Given I call GET /api/users
Given I call POST /api/users
Given I call DELETE /api/users/{userId}
```

### 4.3 When — describe the request

Three When sentences, **each appearing at most once**, freely combinable, all optional.

#### 4.3.1 Request body

```gherkin
When the request body is
  | field | value |
  | ...   | ...   |
```

- The headings are fixed as `field` and `value`.
- The `field` column uses **fieldPath syntax** (section 4.5) to express nesting; the tool assembles the nested JSON.
- The `value` column is interpreted by the **value literal rules** (section 4.6).
- The request is sent with `Content-Type: application/json`.

```gherkin
When the request body is
  | field                | value          |
  | name                 | James          |
  | email                | a@example.com  |
  | profile.age          | 30             |
  | profile.tags[0]      | backend        |
  | profile.tags[1]      | typescript     |
```

Assembles to:

```json
{
  "name": "James",
  "email": "a@example.com",
  "profile": { "age": 30, "tags": ["backend", "typescript"] }
}
```

#### 4.3.2 Query parameters

```gherkin
When the query parameters are
  | name   | value  |
  | status | active |
  | page   | 2      |
```

- The headings are fixed as `name` and `value`.
- Values are appended to the URL as strings and URL-encoded. The **value literal rules do not apply** — a query string is inherently textual.
- Produces `/api/users?status=active&page=2`.

#### 4.3.3 Path parameters

```gherkin
When the path parameters are
  | name   | value |
  | userId | 42    |
```

- The headings are fixed as `name` and `value`.
- Values replace `{name}` placeholders in the Given sentence's path, URL-encoded.
- **Placeholders and parameters must correspond exactly.** A placeholder without a supplied value, or a supplied parameter that does not appear in the path, is a parse error caught before any request is sent.

### 4.4 Then — describe the expected response

#### 4.4.1 Status code

```gherkin
Then the status code should be 201
```

- Exact comparison. At most one such sentence per scenario.

#### 4.4.2 Response fields

```gherkin
Then the response fields should be
  | path | value |
  | ...  | ...   |
```

- The headings are fixed as `path` and `value`.
- The `path` column uses **fieldPath syntax** (section 4.5).
- The `value` column holds either a literal (section 4.6) or an **assertionToken** (section 4.7).
- **Partial comparison semantics**: only the paths listed in the table are verified; all other response fields are ignored. This is deliberate — an unlisted extra field in the response **is not a failure**.
- A scenario may contain several such sentences (results merge), though one is the convention.

#### 4.4.3 Complete example

```gherkin
Feature: User registration

  Scenario: create a user successfully
    Given I call POST /api/users
    When the request body is
      | field | value         |
      | name  | James         |
      | email | a@example.com |
    Then the status code should be 201
    And the response fields should be
      | path            | value         |
      | data.name       | James         |
      | data.email      | a@example.com |
      | data.id         | @exists       |
      | data.createdAt  | @isString     |

  Scenario: reject registration when email is missing
    Given I call POST /api/users
    When the request body is
      | field | value |
      | name  | James |
    Then the status code should be 400
    And the response fields should be
      | path        | value |
      | error.field | email |

  Scenario: list active users
    Given I call GET /api/users
    When the query parameters are
      | name   | value  |
      | status | active |
    Then the status code should be 200
    And the response fields should be
      | path              | value       |
      | data              | @isArray    |
      | data              | @length(3)  |
      | data[0].name      | James       |
      | data[0].status    | active      |

  Scenario: delete a user
    Given I call DELETE /api/users/{userId}
    When the path parameters are
      | name   | value |
      | userId | 42    |
    Then the status code should be 204
```

### 4.5 fieldPath syntax

Used identically by the `field` column of a request body and the `path` column of a response.

| Form                 | Meaning                                                                                                        |
| :------------------- | :------------------------------------------------------------------------------------------------------------- |
| `name`               | A top-level field                                                                                              |
| `profile.age`        | A nested object field                                                                                          |
| `tags[0]`            | An array element (zero-based index)                                                                            |
| `data.items[2].name` | Any depth, freely mixed                                                                                        |
| _(empty string)_     | The response root itself (response side only, for example `@isArray` to verify the whole response is an array) |

- **Indexes must be non-negative integers.** `items[-1]` and `items[a]` are parse errors.
- Field names containing `.` or `[` **are not supported in the first version**; they produce an explicit error rather than a silent misreading.
- **Behaviour when a response path does not resolve**: if the path cannot be walked (an intermediate value is `null` or `undefined`, an array index is out of range, a type does not match), the assertion **fails** and reports that the path does not exist — it never crashes. The exception is `@absent`, which passes.

### 4.6 Value literal rules

Everything in a Gherkin table is a string, so type inference needs explicit rules. Applied **in order**:

| Table text                                 | Interpreted as               | Notes                                                              |
| :----------------------------------------- | :--------------------------- | :----------------------------------------------------------------- |
| Begins with `@`                            | assertionToken               | Response side only; on the request body side this is a parse error |
| `true` / `false`                           | boolean                      | Case-insensitive                                                   |
| `null`                                     | null                         | Case-insensitive                                                   |
| A valid JSON number (`123`, `-4.5`, `1e3`) | number                       |                                                                    |
| Wrapped in double quotes (`"123"`)         | string, outer quotes removed | **The escape hatch for forcing a string**                          |
| Blank or whitespace                        | empty string `""`            |                                                                    |
| Anything else                              | string                       |                                                                    |

Examples: `123` becomes the number `123`; `"123"` becomes the string `"123"`; `true` becomes the boolean `true`; `"true"` becomes the string `"true"`.

> **Note**: query parameters and path parameters **do not** use these rules — they are always strings.

### 4.7 Assertion tokens

Valid only in the `value` column of `the response fields should be`.

| Token          | Passes when                                                                                                |
| :------------- | :--------------------------------------------------------------------------------------------------------- |
| `@exists`      | The path resolves and the value is not `undefined` (`null` **counts as existing**)                         |
| `@absent`      | The path does not resolve, or the value is `undefined`                                                     |
| `@notEmpty`    | The value is a non-empty string, array, or object                                                          |
| `@isString`    | The value is a string                                                                                      |
| `@isNumber`    | The value is a number and not `NaN`                                                                        |
| `@isBoolean`   | The value is a boolean                                                                                     |
| `@isArray`     | The value is an array                                                                                      |
| `@isObject`    | The value is an object, and neither an array nor `null`                                                    |
| `@isNull`      | The value is strictly `null`                                                                               |
| `@length(n)`   | The array or string length equals `n` (a non-negative integer); a non-array, non-string value fails        |
| `@contains(v)` | For an array, an element equals `v`; for a string, `v` is a substring. `v` follows the value literal rules |

- **An unrecognised `@` token is a parse error**, never a string comparison — otherwise a typo would silently pass.
- Literal comparison is **strict**: type and value must both match. Objects and arrays compare by deep equality.

### 4.8 Unsupported Gherkin constructs

Explicitly unsupported in the first version. Each produces a readable error stating why:

- `Scenario Outline` / `Examples`
- `Background`
- `Rule`
- Doc strings (`"""`)
- Tags (`@tag`) — **ignored during parsing without error**, reserving room to use them as a filter later

---

## 5. CLI interface

### 5.1 Command form

```
ts-spec <patterns...> --base-url <url> [options]
```

| Argument / option      | Required | Default | Description                                                                |
| :--------------------- | :------- | :------ | :------------------------------------------------------------------------- |
| `<patterns...>`        | Yes      | —       | One or more feature file paths or globs (for example `specs/**/*.feature`) |
| `--base-url <url>`     | Yes      | —       | The API base URL, joined with the feature file's path                      |
| `--header <"K: V">`    | No       | none    | A header applied to **every** request; may be repeated                     |
| `--timeout <ms>`       | No       | `30000` | Per-request timeout in milliseconds                                        |
| `--output <file>`      | No       | none    | When supplied, additionally writes a JSON report file                      |
| `--verbose`            | No       | `false` | Also dump the request and response of passing scenarios                    |
| `--help` / `--version` | No       | —       | Standard help and version output                                           |

### 5.2 Examples

```bash
# Minimal
ts-spec specs/users.feature --base-url http://localhost:3000

# Many files, with authentication and a report
ts-spec "specs/**/*.feature" \
  --base-url https://staging.example.com \
  --header "Authorization: Bearer $TOKEN" \
  --header "X-Tenant-Id: acme" \
  --output report.json
```

### 5.3 URL assembly

The trailing slash of `--base-url` and the leading slash of the path are normalised so no duplicate slash is produced:
`https://api.example.com/` + `/api/users` → `https://api.example.com/api/users`

If `--base-url` contains a sub-path (for example `https://api.example.com/v2`), that sub-path is preserved as a prefix.

### 5.4 Exit codes

| Code | Meaning                                                                                                                     |
| :--- | :-------------------------------------------------------------------------------------------------------------------------- |
| `0`  | Every scenario passed                                                                                                       |
| `1`  | At least one scenario failed (assertion mismatch, timeout, connection failure)                                              |
| `2`  | Usage or parse error (missing required option, glob matched nothing, feature file syntax error, unrecognised step sentence) |

**Parse errors are caught up front, across all files.** Every feature file is parsed first; if any parse error exists, **not a single request is sent** — all errors are listed and the process exits with `2`. This prevents calling half the API before discovering the specification was wrong.

### 5.5 Execution order

- Feature files run in **lexicographic path order** after glob expansion.
- Scenarios within a file run in **the order they appear**.
- Execution is **serial**, never parallel.
- A failing scenario **does not halt** the run; everything runs before the summary.

---

## 6. Error handling

| Situation                                       | Behaviour                                                                                                                                                                                                                                       |
| :---------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Connection failure (DNS, refused)               | The scenario fails; the message includes the target URL and the underlying cause                                                                                                                                                                |
| Request timeout                                 | The scenario fails; the message states the timeout duration and the target URL                                                                                                                                                                  |
| Non-JSON response (HTML error page, plain text) | If the scenario has response field assertions, it fails with a message stating the response is not JSON, plus the first 500 characters of the raw body. If it only verifies the status code, it **passes normally** — no body parsing is needed |
| Empty response body (such as 204)               | Treated as "no body". Passes when only the status code is verified; any field assertion fails with a message stating the response had no body                                                                                                   |
| Feature file missing / glob matched nothing     | Exit code `2`, message listing the patterns actually used                                                                                                                                                                                       |
| Unrecognised step sentence                      | Exit code `2`, message including the file name, line number, original step text, and the closest valid sentence as a hint                                                                                                                       |

**Every error message must state which file, which line, and which scenario.** This is the key to the tool's usability and may not be omitted.

---

## 7. Output

### 7.1 Terminal report

```
specs/users.feature
  ✓ create a user successfully                        (142ms)
  ✗ reject registration when email is missing         (89ms)

      POST http://localhost:3000/api/users
      Headers:
        Content-Type: application/json
        Authorization: ***
      Body:
        { "name": "James" }

      Response: 422
        { "message": "Validation failed", "error": { "field": "email" } }

      Assertions:
        ✗ status code
            expected: 400
            actual:   422
        ✓ error.field → "email"

  ✓ list active users                                 (67ms)

specs/orders.feature
  ✓ create an order                                   (203ms)

4 scenarios (3 passed, 1 failed)
9 assertions (8 passed, 1 failed)
Duration: 501ms
```

Rules:

- **Failing scenarios dump by default**: the request actually sent (method, URL, headers, body) and the full response. With `--verbose`, passing scenarios dump too.
- **Header masking**: when a header name matches `authorization`, `cookie`, `token`, `secret`, or `api-key` (case-insensitive), its value renders as `***`. This prevents credential leakage into CI logs.
- Failing assertions list expected and actual individually; passing assertions render on one line.
- Colour is disabled automatically in non-TTY environments (CI).

### 7.2 JSON report (`--output`)

```json
{
  "startedAt": "2026-08-14T09:12:03.221Z",
  "durationMilliseconds": 501,
  "baseUrl": "http://localhost:3000",
  "summary": {
    "featureSpecCount": 2,
    "scenarioCount": 4,
    "passedScenarioCount": 3,
    "failedScenarioCount": 1,
    "assertionCount": 9,
    "passedAssertionCount": 8,
    "failedAssertionCount": 1
  },
  "featureSpecs": [
    {
      "filePath": "specs/users.feature",
      "name": "User registration",
      "scenarios": [
        {
          "name": "reject registration when email is missing",
          "lineNumber": 14,
          "passed": false,
          "durationMilliseconds": 89,
          "request": {
            "method": "POST",
            "url": "http://localhost:3000/api/users",
            "headers": { "Content-Type": "application/json", "Authorization": "***" },
            "body": { "name": "James" }
          },
          "response": {
            "statusCode": 422,
            "body": { "message": "Validation failed", "error": { "field": "email" } }
          },
          "assertions": [
            {
              "kind": "statusCode",
              "fieldPath": null,
              "passed": false,
              "expected": 400,
              "actual": 422,
              "failureReason": "status code mismatch"
            },
            {
              "kind": "fieldValue",
              "fieldPath": "error.field",
              "passed": true,
              "expected": "email",
              "actual": "email",
              "failureReason": null
            }
          ]
        }
      ]
    }
  ]
}
```

- Header values are **masked in the JSON report as well**.
- The report is still written when the run fails (exit code 1).

---

## 8. Architecture

Clean / Onion layering, with role words adjusted for a CLI context. Dependencies always point inward to the domain.

```
   CLI entry ──▶ Application ──▶ Domain ◀── Infrastructure
   (Command)     (use cases)     (core)     (Repository / Proxy / Reporter)
                                   ▲
                   src/domain/interface/ holds every outbound interface, one per file
```

### 8.1 Role words

| Role            | Suffix        | Layer          | Instances in this project         |
| :-------------- | :------------ | :------------- | :-------------------------------- |
| CLI entry point | `Command`     | controller     | `RunSpecCommand`                  |
| Application     | `Application` | application    | `RunSpecApplication`              |
| Domain service  | `Service`     | domain         | `SpecExecutionService`            |
| Repository      | `Repository`  | infrastructure | `FeatureSpecRepository`           |
| Proxy           | `Proxy`       | infrastructure | `ApiRequestProxy`                 |
| Reporter        | `Reporter`    | infrastructure | `ConsoleReporter`, `JsonReporter` |

> **`Controller` becomes `Command`**: the entry point here is a CLI rather than HTTP or IPC, and `Command` is the correct CLI vocabulary. The responsibility is unchanged — argument and response translation only, **with no business logic**.
>
> **`Reporter` is a new role**: writing results to a terminal and to a file is an infrastructure capability (it knows about ANSI codes and the file system), but it is neither persistence (Repository) nor an external API call (Proxy). A distinct, explicit role is better than forcing it into an existing word.

### 8.2 Domain internals

The domain is divided by **kind** into five folders only — no `parser`, `http`, or `assertion` concept folders.

**`entity/` (rich classes with behaviour)**

| Entity           | Core behaviour                                                                                                                         |
| :--------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| `FeatureSpec`    | Holds the file path, the name, and its set of `Scenario` objects                                                                       |
| `Scenario`       | `buildApiRequest(baseUrl, headers)` assembles the `apiRequest`; `verify(apiResponse)` returns the set of `assertionResult`             |
| `FieldAssertion` | `verify(responseBody)` — **the decision logic for every kind of assertion lives here**, and it is the core computation of this project |
| `FieldPath`      | `resolve(responseBody)` reads a value at a path; `assignInto(target, value)` assembles a nested request body                           |

**`vo/` (immutable data `type`)**: `apiRequest`, `apiResponse`, `assertionResult`

**`dto/` (the domain's only return shape to the application)**: `ScenarioResultDto`, `FeatureSpecResultDto`, `SpecRunResultDto`

**`service/`**: `SpecExecutionService` — obtains `FeatureSpec` entities through `IFeatureSpecRepository`, calls `IApiRequestProxy` per scenario, lets the entity verify itself, and converts to DTOs

**`interface/` (one per file)**: `iFeatureSpecRepository.ts`, `iApiRequestProxy.ts`, `iReporter.ts`

### 8.3 Call chain

```
CLI argv → RunSpecCommand → RunSpecApplication → SpecExecutionService
  → IFeatureSpecRepository (implementation parses .feature) → FeatureSpec entity
  → IApiRequestProxy (implementation performs HTTP) → apiResponse
  → entity verifies itself → service converts to DTO
  → Application passes the DTO to IReporter
```

**The application never touches an entity**; it receives DTOs only.

### 8.4 Key design constraints

- **The domain does not know about the Gherkin AST.** `@cucumber/gherkin` types appear only inside `FeatureSpecRepository`, which translates the AST into `FeatureSpec` entities. This guarantees that replacing the parser leaves the core logic untouched.
- **The domain does not know about fetch, ANSI codes, or the file system.**
- **Matching and translating step sentences is infrastructure** (`FeatureSpecRepository`); **deciding whether an assertion holds is domain** (`FieldAssertion`). The former is format parsing, the latter is a domain rule.
- **Assertion logic lives on entity methods** (Tell, Don't Ask). It may not be extracted into loose helper functions or `private static` methods.

---

## 9. Acceptance scenarios

These define implementation completeness. Each maps to a test case.

### 9.1 Parsing

| ID     | Situation                                           | Expected                                                                   |
| :----- | :-------------------------------------------------- | :------------------------------------------------------------------------- |
| AC-P1  | A valid feature file with several scenarios         | All parse correctly into `FeatureSpec` and `Scenario`                      |
| AC-P2  | An unrecognised step sentence                       | Exit `2`, message includes file, line, and original text                   |
| AC-P3  | A scenario with no Given                            | Exit `2`, message names the scenario missing its Given                     |
| AC-P4  | Two Given sentences                                 | Exit `2`                                                                   |
| AC-P5  | A scenario with no Then                             | Exit `2`                                                                   |
| AC-P6  | Steps out of order (Then before When)               | Exit `2`                                                                   |
| AC-P7  | A `Scenario Outline` is used                        | Exit `2`, message explicitly states it is unsupported in the first version |
| AC-P8  | A `Background` is used                              | Exit `2`, message explicitly states it is unsupported in the first version |
| AC-P9  | A tag such as `@smoke` appears                      | Ignored without error; the run proceeds                                    |
| AC-P10 | One of several files fails to parse                 | **Not a single request is sent**; all errors listed, exit `2`              |
| AC-P11 | Wrong table headings (such as `\| key \| value \|`) | Exit `2`, message states the headings must be `field` and `value`          |
| AC-P12 | The glob matched no files                           | Exit `2`, message lists the patterns used                                  |

### 9.2 Request assembly

| ID     | Situation                                        | Expected                                             |
| :----- | :----------------------------------------------- | :--------------------------------------------------- |
| AC-R1  | A flat request body                              | The corresponding flat JSON is assembled             |
| AC-R2  | A nested body via dot paths (`profile.age`)      | Nested JSON is assembled                             |
| AC-R3  | A body with array indexes (`tags[0]`, `tags[1]`) | An array is assembled                                |
| AC-R4  | The value `123`                                  | The number `123` is sent                             |
| AC-R5  | The value `"123"`                                | The string `"123"` is sent                           |
| AC-R6  | The values `true`, `null`, and blank             | A boolean, a null, and an empty string respectively  |
| AC-R7  | `@exists` appears in a request body value        | Exit `2` (assertion tokens are invalid in a request) |
| AC-R8  | Query parameters present                         | Correctly appended to the URL and encoded            |
| AC-R9  | Path parameters present                          | Placeholders correctly substituted and encoded       |
| AC-R10 | A placeholder with no supplied parameter         | Exit `2`; no request is sent                         |
| AC-R11 | A supplied parameter absent from the path        | Exit `2`; no request is sent                         |
| AC-R12 | A GET with no When sentence                      | A GET with no body is sent                           |
| AC-R13 | Base URL trailing slash plus path leading slash  | No duplicate slash                                   |
| AC-R14 | A base URL containing a sub-path                 | The sub-path is preserved as a prefix                |
| AC-R15 | Several `--header` options                       | All are applied to every request                     |

### 9.3 Verification

| ID     | Situation                                                                      | Expected                                                                            |
| :----- | :----------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| AC-V1  | Status code matches / does not match                                           | Passes / fails and reports expected and actual                                      |
| AC-V2  | A field value matches exactly                                                  | Passes                                                                              |
| AC-V3  | A field value differs in type (response `"1"` versus expected `1`)             | **Fails** (strict equality)                                                         |
| AC-V4  | A nested path (`data.user.name`)                                               | Resolves and compares correctly                                                     |
| AC-V5  | An array index path (`data[0].name`)                                           | Resolves and compares correctly                                                     |
| AC-V6  | The path does not exist                                                        | Fails with a message stating the path does not exist (no crash)                     |
| AC-V7  | An array index out of range                                                    | Fails with a message stating the path does not exist                                |
| AC-V8  | `@exists` against a present / absent field                                     | Passes / fails                                                                      |
| AC-V9  | `@exists` against a field whose value is `null`                                | **Passes** (null counts as existing)                                                |
| AC-V10 | `@absent` against an absent field                                              | Passes                                                                              |
| AC-V11 | `@notEmpty` against an empty string / empty array / a value                    | Fails / fails / passes                                                              |
| AC-V12 | `@isNumber`, `@isString`, `@isBoolean`, `@isArray`, `@isObject`, `@isNull`     | Each passes on a type match and fails otherwise                                     |
| AC-V13 | `@length(3)` against a 3-element array / a 2-element array / a non-array       | Passes / fails / fails                                                              |
| AC-V14 | `@contains(x)` against an array containing x / a string containing x / neither | Passes / passes / fails                                                             |
| AC-V15 | An unknown token `@isEmail`                                                    | Exit `2` (caught at parse time)                                                     |
| AC-V16 | The response contains extra unlisted fields                                    | **Passes** (partial comparison semantics)                                           |
| AC-V17 | An empty path with `@isArray` (verifying the root is an array)                 | The root is verified correctly                                                      |
| AC-V18 | A scenario with several assertions, some failing                               | The scenario fails, but **every assertion still runs and is reported individually** |

### 9.4 Execution and robustness

| ID    | Situation                                                 | Expected                                                                                    |
| :---- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| AC-E1 | The request times out                                     | The scenario fails with a message naming the timeout and URL; the process **does not hang** |
| AC-E2 | The connection is refused                                 | The scenario fails with a message including the URL and underlying cause                    |
| AC-E3 | An HTML error page with field assertions present          | Fails with a message stating the response is not JSON, plus the first 500 characters        |
| AC-E4 | An HTML error page with only a status code assertion      | **Passes**                                                                                  |
| AC-E5 | A 204 with an empty body and only a status code assertion | Passes                                                                                      |
| AC-E6 | A 204 with an empty body and field assertions             | Fails with a message stating the response had no body                                       |
| AC-E7 | An earlier scenario failed                                | Later scenarios **still run**                                                               |
| AC-E8 | Several feature files                                     | Run serially in lexicographic path order, then file order                                   |

### 9.5 Output

| ID    | Situation                                | Expected                                                            |
| :---- | :--------------------------------------- | :------------------------------------------------------------------ |
| AC-O1 | Everything passes                        | Exit `0`, totals shown in the terminal                              |
| AC-O2 | Anything fails                           | Exit `1`                                                            |
| AC-O3 | A failing scenario                       | The terminal dumps the request and response                         |
| AC-O4 | A passing scenario without `--verbose`   | No dump                                                             |
| AC-O5 | A passing scenario with `--verbose`      | Dumped                                                              |
| AC-O6 | An `Authorization` header is supplied    | The value renders as `***` in both the terminal and the JSON report |
| AC-O7 | `--output` is supplied                   | A JSON file matching the structure in section 7.2 is written        |
| AC-O8 | The run fails and `--output` is supplied | The JSON report is **still written**                                |
| AC-O9 | A non-TTY environment                    | No ANSI codes are emitted                                           |

---

## 10. Testing strategy

Per existing project conventions:

- **Entities are unit tested directly.** `FieldAssertion` (the decision for every assertion token), `FieldPath` (resolution and nested assembly), and `Scenario` (request assembly and verification orchestration) are the core computation; test each with table-driven cases.
- **Domain services are not tested in isolation and are never faked.** `SpecExecutionService` has no interface and is injected into the application as a concrete instance.
- **Application tests inject the real domain service and real entities**, mocking only the outermost interfaces (`IFeatureSpecRepository`, `IApiRequestProxy`, `IReporter`, using `vi.fn`). Testing the application therefore also exercises the service and the entities — this amplification is deliberate.
- **No real API calls are made.** `IApiRequestProxy` always returns a fixed `apiResponse` through `vi.fn`; timeouts and connection failures are simulated with `mockRejectedValue`.
- **The repository's Gherkin parsing is tested separately**, using real `.feature` files under `tests/.../testdata/` (including error cases) to verify both parse results and error message content.
- **Mocks target interfaces only** — never hand-written fake implementation classes.

---

## 11. Open items

Left to the implementation stage; they do not affect the authority of this document:

- The npm package name and bin name (provisionally `ts-spec`)
- Whether to publish to the npm registry (the first version can use a local `bun link`)
