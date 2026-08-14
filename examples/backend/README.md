# Student Grade API — example backend

A tiny student grade backend, used as a target to point ts-spec feature files at.

It has **no dependencies and no database**. The whole class is ten students hardcoded in
`src/seed/studentSeed.ts`, read once at startup by `src/seed/studentSeedParser.ts` and then
held in memory. Restarting the server restores the seeded ten, so repeated spec runs always
start from the same state.

## Running it

Node 22.18 or newer runs the TypeScript sources directly — there is no build step.

```
node src/server.ts            # or: npm start
PORT=4000 node src/server.ts  # default port is 3000
```

```
curl http://localhost:3000/health
# {"status":"ok"}
```

## Endpoints

### Student records (CRUD)

| Method   | Path            | Status | Body                                             |
| :------- | :-------------- | :----- | :----------------------------------------------- |
| `GET`    | `/students`     | 200    | `{ "students": [...], "count": 10 }`             |
| `GET`    | `/students/:id` | 200    | `{ "id", "name", "className", "score" }`         |
| `POST`   | `/students`     | 201    | the created student, with its assigned `id`      |
| `PUT`    | `/students/:id` | 200    | the replaced student (a full payload, not patch) |
| `DELETE` | `/students/:id` | 200    | `{ "deleted": true, "student": { ... } }`        |

`POST` and `PUT` take the same payload, and every field is required:

```json
{ "name": "Kevin Su", "className": "Year 3 Class A", "score": 90 }
```

`score` must be a number between 0 and 100. All validation problems are reported at once:

```
400 { "error": "validationFailed", "message": "...", "details": ["score must be between 0 and 100"] }
404 { "error": "studentNotFound",  "message": "No student exists with id 999." }
400 { "error": "invalidStudentId", "message": "\"abc\" is not a valid student id; ..." }
```

`DELETE` answers 200 with a body rather than 204, so a feature file has response fields to
assert against.

### Class statistics

One endpoint per measure. Each answers with the same shape:

| Method | Path                             | `metric`            | `method`              |
| :----- | :------------------------------- | :------------------ | :-------------------- |
| `GET`  | `/statistics/average`            | `average`           | `arithmeticMean`      |
| `GET`  | `/statistics/standard-deviation` | `standardDeviation` | `population`          |
| `GET`  | `/statistics/median`             | `median`            | `middleValue`         |
| `GET`  | `/statistics/p95`                | `p95`               | `linearInterpolation` |

```json
{ "metric": "average", "value": 79, "method": "arithmeticMean", "sampleSize": 10 }
```

Definitions, since these are the parts worth pinning down:

- **average** — the arithmetic mean of every score.
- **standard deviation** — the **population** standard deviation: the class is the whole
  population being described, not a sample of a larger group, so the squared deviations are
  divided by N rather than by N − 1.
- **median** — the middle score, or the mean of the two middle scores when the class size is
  even.
- **P95** — the 95th percentile by **linear interpolation** between the neighbouring scores,
  the same definition as Excel's `PERCENTILE.INC` and NumPy's default. With ten students the
  rank lands at 8.55, so the answer sits between the 9th and 10th scores rather than snapping
  to whichever student happens to occupy a rank.

Every value is rounded to two decimal places, so a feature file can assert an exact number
without fighting floating point noise. An empty class returns `"value": null` with
`"sampleSize": 0` — no distribution exists, and `0` would be a misleading answer.

The statistics always describe the **current** contents of the repository, so creating or
deleting a student changes them immediately.

### Seeded values

The ten seeded scores are chosen to make the four measures checkable by hand:

```
58  66  72  74  78  81  85  88  92  96

average = 79      median = 79.5      standardDeviation = 11.24      p95 = 94.2
```

## Pointing ts-spec at it

```
node examples/backend/src/server.ts &
bun run dev -- your-specs/*.feature --base-url http://localhost:3000
```

## Layout

```
src/
  server.ts                  node:http listener and the route table
  httpSupport.ts             reading a JSON body, writing a JSON response
  studentRoutes.ts           the CRUD handlers
  statisticsRoutes.ts        the four statistics handlers
  studentRepository.ts       the in-memory class
  gradeStatistics.ts         average, standard deviation, median, P95
  validateStudentPayload.ts  create/replace payload rules
  types.ts                   every shape the API works with
  seed/studentSeed.ts        the ten hardcoded students
  seed/studentSeedParser.ts  seed rows -> students
```
