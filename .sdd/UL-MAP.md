# UL-MAP — Ubiquitous Language Map

> **This document is the naming authority for the entire project.** Every entity, action, and identifier must use a term defined here. Inventing synonyms is forbidden.
>
> When adding a business concept, add it to this map **in the same commit** as the code that introduces it. Code and this map must not drift.

- **Project**: ts-spec — a CLI tool that reads Gherkin `.feature` files, calls APIs, and verifies responses
- **Last updated**: 2026-08-14

---

## 1. How to use this map

1. **Look here first.** Before naming any class, method, variable, or document heading, find the concept in this map and use the exact term.
2. **One concept, one word.** If two words could describe the same thing, this map picks one and Section 7 records the rejected alternatives.
3. **Full words only.** No abbreviations anywhere — not in code, not in documents. `expectedStatusCode`, never `expStatus`.
4. **The term is the same everywhere.** The word used in the PRD, in a class name, in a variable name, and in an error message shown to the user is the same word.

---

## 2. Core domain concepts

| Term                      | Identifier            | Definition                                                                                                                                                                                 |
| :------------------------ | :-------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Feature spec**          | `featureSpec`         | The complete specification described by one `.feature` file. Contains a name, a file path, and one or more scenarios. This is the unit a user authors and version-controls.                |
| **Scenario**              | `scenario`            | One independent API call together with everything expected of its response. **The atomic unit of execution and reporting.** A scenario never shares state with another scenario.           |
| **API request**           | `apiRequest`          | The concrete HTTP request assembled from a scenario — method, resolved URL, headers, and body. What actually goes out on the wire.                                                         |
| **API response**          | `apiResponse`         | The concrete HTTP response received — status code, parsed body, and raw body text. What actually came back.                                                                                |
| **Field assertion**       | `fieldAssertion`      | A single expectation about one location in the response body. Pairs a `fieldPath` with either an expected literal value or an `assertionToken`.                                            |
| **Field path**            | `fieldPath`           | The path that locates a value inside a JSON structure, such as `data.items[0].name`. Used both to read from a response body and to assemble a nested request body.                         |
| **Assertion token**       | `assertionToken`      | A built-in directive written in place of a literal value, always beginning with `@` — for example `@exists`, `@isNumber`, `@length(3)`. The complete set is fixed and listed in Section 6. |
| **Status code assertion** | `statusCodeAssertion` | The expectation about the response status code. Distinct from a `fieldAssertion` because it targets the response envelope, not the body.                                                   |

### 2.1 Terms the user writes vs. terms the tool produces

The distinction below is deliberate and must be preserved — it is the difference between **what was declared** and **what actually happened**.

| Declared by the user (input) | Produced by the tool (output) |
| :--------------------------- | :---------------------------- |
| `featureSpec`                | `featureSpecResult`           |
| `scenario`                   | `scenarioResult`              |
| `fieldAssertion`             | `assertionResult`             |
| `expectedValue`              | `actualValue`                 |
| `expectedStatusCode`         | `actualStatusCode`            |

Never use `scenario` where `scenarioResult` is meant, and never use `fieldAssertion` where `assertionResult` is meant.

---

## 3. Result and reporting concepts

| Term                    | Identifier          | Definition                                                                                                                                                                 |
| :---------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Assertion result**    | `assertionResult`   | The outcome of verifying one `fieldAssertion` or `statusCodeAssertion`: whether it passed, the expected value, the actual value, and a failure reason when it failed.      |
| **Scenario result**     | `scenarioResult`    | The outcome of one scenario: whether it passed, every `assertionResult` it produced, the `apiRequest` that was sent, the `apiResponse` received, and the elapsed duration. |
| **Feature spec result** | `featureSpecResult` | The outcome of one `.feature` file: its file path, its name, and every `scenarioResult` within it.                                                                         |
| **Spec run result**     | `specRunResult`     | The outcome of one complete CLI invocation: every `featureSpecResult` plus the aggregate `runSummary`.                                                                     |
| **Run summary**         | `runSummary`        | Aggregate counts across a spec run: scenario counts, assertion counts, and totals for passed and failed.                                                                   |
| **Failure reason**      | `failureReason`     | A human-readable explanation of why one assertion failed. `null` when the assertion passed.                                                                                |
| **Spec run**            | `specRun`           | One complete CLI invocation, from argument parsing to exit code.                                                                                                           |

### 3.1 Outcome vocabulary

A result is described as **passed** or **failed**. Nothing else.

| Use                   | Do not use                                                                |
| :-------------------- | :------------------------------------------------------------------------ |
| `passed` / `failed`   | `success` / `error`, `ok` / `notOk`, `green` / `red`, `valid` / `invalid` |
| `passedScenarioCount` | `successCount`, `numPassed`                                               |

**`error` is reserved** for conditions that prevent execution — a parse error, a connection error, a usage error. A scenario whose assertions did not hold has **failed**; it has not "errored".

---

## 4. Request assembly concepts

| Term                       | Identifier              | Definition                                                                                                                                                                             |
| :------------------------- | :---------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HTTP method**            | `httpMethod`            | One of `GET`, `POST`, `PUT`, `PATCH`, `DELETE`. Normalized to upper case.                                                                                                              |
| **Routing path**           | `routingPath`           | The path written in the feature file, beginning with `/` and optionally containing `{name}` placeholders. **Part of the API contract, therefore part of the spec.**                    |
| **Base URL**               | `baseUrl`               | The scheme, host, and optional path prefix of the target environment. Supplied through the CLI, never written in a feature file — it is a deployment detail, not part of the contract. |
| **Resolved URL**           | `resolvedUrl`           | The final URL sent on the wire: `baseUrl` joined with `routingPath`, with path placeholders substituted and query parameters appended.                                                 |
| **Path parameter**         | `pathParameter`         | A value that replaces a `{name}` placeholder in the `routingPath`. Always treated as a string.                                                                                         |
| **Query parameter**        | `queryParameter`        | A name-and-value pair appended to the URL as a query string. Always treated as a string.                                                                                               |
| **Request header**         | `requestHeader`         | A header applied to every request in the run. Supplied through the CLI, never written in a feature file — credentials must not reach version control.                                  |
| **Request body**           | `requestBody`           | The JSON payload assembled from the feature file table. Sent with `Content-Type: application/json`.                                                                                    |
| **Value literal**          | `valueLiteral`          | The raw text in a table cell, before type interpretation.                                                                                                                              |
| **Literal interpretation** | `interpretValueLiteral` | The rule set that turns a `valueLiteral` into a typed JSON value (see PRD section 4.6).                                                                                                |

---

## 5. Built-in step vocabulary

The tool recognises a **fixed** set of step sentences. Users write **no step definitions** — this is the defining property of the tool, and the term `step definition` appears in this project only to state that we do not have them.

| Term              | Identifier     | Definition                                                                              |
| :---------------- | :------------- | :-------------------------------------------------------------------------------------- |
| **Step**          | `step`         | One `Given` / `When` / `Then` line in a feature file.                                   |
| **Step sentence** | `stepSentence` | One of the fixed sentence forms the tool recognises.                                    |
| **Step keyword**  | `stepKeyword`  | `Given`, `When`, or `Then`. `And` and `But` inherit the preceding keyword.              |
| **Data table**    | `dataTable`    | The pipe-delimited table attached to a step.                                            |
| **Table heading** | `tableHeading` | The first row of a `dataTable`. Headings are fixed per step sentence and are validated. |

### 5.1 The recognised step sentences

| Step sentence                             | Purpose                           |
| :---------------------------------------- | :-------------------------------- |
| `Given I call <METHOD> <path>`            | Declares the API being called     |
| `When the request body is`                | Declares the `requestBody`        |
| `When the query parameters are`           | Declares the `queryParameter` set |
| `When the path parameters are`            | Declares the `pathParameter` set  |
| `Then the status code should be <number>` | Declares the `expectedStatusCode` |
| `Then the response fields should be`      | Declares the `fieldAssertion` set |

> Adding a step sentence means adding a row here **and** to PRD section 4, in the same commit.

---

## 6. Assertion token vocabulary

Every `assertionToken`, its identifier, and what it means. This table is the complete set — an unrecognised `@` token is a parse error, never a string comparison.

| Token          | Identifier       | Passes when                                                                           |
| :------------- | :--------------- | :------------------------------------------------------------------------------------ |
| `@exists`      | `existsToken`    | The path resolves and the value is not `undefined` (`null` counts as existing)        |
| `@absent`      | `absentToken`    | The path does not resolve, or the value is `undefined`                                |
| `@notEmpty`    | `notEmptyToken`  | The value is a non-empty string, array, or object                                     |
| `@isString`    | `isStringToken`  | The value is a string                                                                 |
| `@isNumber`    | `isNumberToken`  | The value is a number and not `NaN`                                                   |
| `@isBoolean`   | `isBooleanToken` | The value is a boolean                                                                |
| `@isArray`     | `isArrayToken`   | The value is an array                                                                 |
| `@isObject`    | `isObjectToken`  | The value is an object, and neither an array nor `null`                               |
| `@isNull`      | `isNullToken`    | The value is strictly `null`                                                          |
| `@length(n)`   | `lengthToken`    | The array or string length equals `n`                                                 |
| `@contains(v)` | `containsToken`  | The array contains an element equal to `v`, or the string contains `v` as a substring |

### 6.1 Comparison vocabulary

| Term                   | Identifier          | Definition                                                                                                                                              |
| :--------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Exact comparison**   | `exactComparison`   | Literal values must match in both type and value. `"1"` does not equal `1`.                                                                             |
| **Partial comparison** | `partialComparison` | Only the paths listed in the table are verified; unlisted response fields are ignored and never cause a failure. **This is the default and only mode.** |

---

## 7. Rejected synonyms

The left column is what we say. The right column is what the same concept is commonly called elsewhere — **these words must not appear** in code, documents, or error messages when the left-hand concept is meant.

| We say              | We never say                                                                                                                                    |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| `scenario`          | test, test case, spec case, example, check                                                                                                      |
| `featureSpec`       | test suite, spec file, collection, feature file _(as an identifier — "feature file" is acceptable in prose when referring to the file on disk)_ |
| `fieldAssertion`    | expectation, check, rule, constraint                                                                                                            |
| `assertionToken`    | matcher, validator, predicate, directive, macro                                                                                                 |
| `fieldPath`         | selector, JSON path, key path, accessor, pointer                                                                                                |
| `apiRequest`        | call, hit, invocation, payload _(payload means only the body, if at all — prefer `requestBody`)_                                                |
| `apiResponse`       | result, reply, return                                                                                                                           |
| `routingPath`       | endpoint, route, URI, resource                                                                                                                  |
| `baseUrl`           | host, server, environment, target                                                                                                               |
| `verify`            | validate, check, assert, test _(as a method name)_                                                                                              |
| `passed` / `failed` | success / error, ok, green / red                                                                                                                |
| `Reporter`          | writer, printer, formatter, logger                                                                                                              |
| `Command`           | handler, controller, entry, runner                                                                                                              |
| _(no such thing)_   | step definition, glue code, world, hook                                                                                                         |

---

## 8. Layer role vocabulary

Role suffixes are fixed. These are the only roles in the project.

| Role                             | Suffix        | Layer          | Instances                         |
| :------------------------------- | :------------ | :------------- | :-------------------------------- |
| CLI entry point                  | `Command`     | controller     | `RunSpecCommand`                  |
| Use-case orchestration           | `Application` | application    | `RunSpecApplication`              |
| Domain service                   | `Service`     | domain         | `SpecExecutionService`            |
| Entity persistence and retrieval | `Repository`  | infrastructure | `FeatureSpecRepository`           |
| External API call                | `Proxy`       | infrastructure | `ApiRequestProxy`                 |
| Result output                    | `Reporter`    | infrastructure | `ConsoleReporter`, `JsonReporter` |

**`Handler` and `Manager` are forbidden as role words.** The receiving end of a CLI invocation is a `Command`.

---

## 9. Action vocabulary

The verb used for each operation. One verb per operation — do not vary it for readability.

| Action       | Identifier        | Performed by                      | Meaning                                                                                                           |
| :----------- | :---------------- | :-------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **Parse**    | `parse`           | `FeatureSpecRepository`           | Turn a `.feature` file into a `FeatureSpec` entity. Fails with a parse error that names file, line, and scenario. |
| **Assemble** | `buildApiRequest` | `Scenario`                        | Turn a scenario plus `baseUrl` and headers into an `apiRequest`.                                                  |
| **Resolve**  | `resolve`         | `FieldPath`                       | Read the value at this path out of a response body.                                                               |
| **Assign**   | `assignInto`      | `FieldPath`                       | Write a value at this path into a request body under construction.                                                |
| **Send**     | `send`            | `ApiRequestProxy`                 | Perform the HTTP call and return an `apiResponse`.                                                                |
| **Verify**   | `verify`          | `Scenario`, `FieldAssertion`      | Compare an `apiResponse` against expectations and produce results. **Never `validate`, `check`, or `assert`.**    |
| **Execute**  | `execute`         | `SpecExecutionService`            | Run every scenario of every feature spec and return the `specRunResult`.                                          |
| **Report**   | `report`          | `ConsoleReporter`, `JsonReporter` | Render a `specRunResult` to a destination.                                                                        |

---

## 10. CLI vocabulary

| Term             | Identifier            | Definition                                                                  |
| :--------------- | :-------------------- | :-------------------------------------------------------------------------- |
| **Pattern**      | `pattern`             | A file path or glob naming which feature files to run.                      |
| **Timeout**      | `timeoutMilliseconds` | The per-request limit in milliseconds. Always named with its unit.          |
| **Output path**  | `outputPath`          | Where the JSON report is written.                                           |
| **Verbose**      | `verbose`             | Whether passing scenarios also dump their request and response.             |
| **Exit code**    | `exitCode`            | `0` all passed, `1` at least one scenario failed, `2` usage or parse error. |
| **Masked value** | `maskedValue`         | The literal `***` substituted for a credential header value in all output.  |

### 10.1 Error categories

| Term                 | Identifier        | Exit code | Definition                                                                                                                                |
| :------------------- | :---------------- | :-------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| **Usage error**      | `usageError`      | `2`       | The invocation itself is wrong — a required option is missing, or a glob matched nothing.                                                 |
| **Parse error**      | `parseError`      | `2`       | A feature file could not be turned into a `FeatureSpec` — unrecognised step sentence, wrong table heading, unsupported Gherkin construct. |
| **Connection error** | `connectionError` | `1`       | The request could not reach the API. Fails the scenario; does not stop the run.                                                           |
| **Timeout error**    | `timeoutError`    | `1`       | The request exceeded `timeoutMilliseconds`. Fails the scenario; does not stop the run.                                                    |

Note the split: an error that means **the spec is wrong** stops everything before any request is sent. An error that means **the API is wrong or unreachable** fails one scenario and the run continues.

---

## 11. Naming rules for identifiers

| Kind                 | Convention                                 | Example                                                              |
| :------------------- | :----------------------------------------- | :------------------------------------------------------------------- |
| Entity class         | `PascalCase`, domain noun, no `Dto` suffix | `FieldAssertion`                                                     |
| Domain DTO type      | `PascalCase` with `Dto` suffix             | `ScenarioResultDto`                                                  |
| Value object type    | `camelCase`                                | `apiRequest`, `assertionResult`                                      |
| CLI request type     | `PascalCase` with `Request` suffix         | `RunSpecRequest`                                                     |
| Interface            | `I` prefix, `PascalCase`, one per file     | `IApiRequestProxy`                                                   |
| Implementation class | Plain role name, no technology prefix      | `ApiRequestProxy`, not `FetchApiRequestProxy`                        |
| Interface file       | `i` prefix, `camelCase`                    | `iApiRequestProxy.ts`                                                |
| Implementation file  | `camelCase` role name                      | `apiRequestProxy.ts`                                                 |
| Count variable       | Noun plus `Count`                          | `failedScenarioCount`, not `numFailed`                               |
| Duration variable    | Noun plus unit                             | `durationMilliseconds`, not `duration` or `elapsed`                  |
| Boolean              | Reads as a predicate                       | `passed`, `verbose`, `sufficient` — not `isPassed`, `flag`, `status` |
