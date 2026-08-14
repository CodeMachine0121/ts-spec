# Acceptance criteria for the example backend

The executable specification of [`examples/backend`](../backend), written entirely in
ts-spec's built-in step sentences (PRD chapter 4). There are no step definitions, because
there is nothing to define — every sentence below already exists in the tool.

**23 scenarios, 101 assertions, four files.**

| File                         | What it pins down                                                | Scenarios |
| :--------------------------- | :--------------------------------------------------------------- | --------: |
| `service-health.feature`     | The service is up                                                |         1 |
| `class-statistics.feature`   | Average, standard deviation, median, and P95 of the seeded class |         5 |
| `student-records.feature`    | Listing, fetching, admitting, correcting, and removing a student |         7 |
| `student-validation.feature` | What the API refuses, and the message it refuses with            |        10 |

Files run in lexicographic path order, and scenarios run in file order, so the mutating
file (`student-records`) always runs after the statistics have been read from the pristine
seed.

## Running them

```
examples/run-specs.sh
```

That script builds the CLI, starts the backend, waits for `/health`, runs the specs against
the built `dist/main.js`, and shuts the backend down again whatever the outcome — it exits
with ts-spec's own exit code, so it drops straight into CI. Extra options are forwarded:
`examples/run-specs.sh --verbose`.

**Every run needs a backend that has just started**, which is why the script starts its own
and refuses to reuse one already listening on the port. The class lives in memory and ids
are never reused: `student-records.feature` returns the class to its seeded ten records,
but the id counter has moved on, so the student it admits is id 11 only on a fresh process.

By hand, the equivalent is:

```
node examples/backend/src/server.ts &
ts-spec "examples/features/*.feature" --base-url http://localhost:3000
```

## What is covered

- **Status codes** — 200, 201, 400, 404, 405.
- **Exact field values** across every response shape, including nested paths
  (`student.score`) and array indexes (`students[0].name`, `students[9].score`).
- **Assertion tokens** — `@isArray`, `@isString`, `@isNumber`, `@length(n)`,
  `@contains(v)`, `@exists`'s counterpart `@absent` (used both for a field that should
  never appear and for `students[10]`, an index past the end of the array).
- **Partial comparison** — every scenario lists only the paths it cares about; the
  responses carry more fields than the tables mention, and that is not a failure.
- **Value literal rules** — `90` is sent as a number, `"90"` as a string, and
  `student-validation.feature` uses exactly that difference to pin down the API's refusal
  to accept a numeric string as a score.
- **Path parameters** — `/students/{studentId}` with the value supplied from the table.
- **Live statistics** — `student-records.feature` asserts the average moves from `79` to
  `80.91` once an eleventh student is admitted, which is what makes the statistics
  endpoints demonstrably read from current state rather than from the seed.

## What is not covered

- **Query parameters.** The built-in `When the query parameters are` sentence has no
  target here: the backend has no endpoint that reads a query string. Adding one (say
  `GET /students?className=`) would be the natural way to exercise it.
- **Timeouts and connection failures.** These are properties of the runner, not of this
  API, and belong in the tool's own test suite.
- **Authentication.** The backend has none, so `--header` is never needed. In a real
  service the credential would come from the CLI and stay out of these files entirely.

## A caveat on running them today

The ts-spec runner is not implemented yet — `src/main.ts` currently parses the CLI and
exits with `2`. These files were verified by parsing them with `@cucumber/gherkin`,
checking every sentence against PRD chapter 4, and executing them against the running
backend through an equivalent harness: 23 scenarios, 101 assertions, all passing. They are
therefore true statements about the backend, and they double as a fixture for the runner
itself once it lands.
