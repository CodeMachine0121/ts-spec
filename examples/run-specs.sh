#!/usr/bin/env bash
#
# Build the CLI, start the example backend on a fresh process, run the ts-spec acceptance
# criteria against it with the built command file, and shut the backend down again —
# whatever the outcome.
#
#   examples/run-specs.sh                  # run every feature file
#   examples/run-specs.sh --verbose        # extra options are forwarded to ts-spec
#   examples/run-specs.sh --output report.json
#
# The specs run against `dist/main.js`, the artefact a user would actually install, so a
# build that breaks packaging fails here rather than passing on source that only ever ran
# through bun.
#
# Environment:
#   PORT              port for the example backend (default 3000)
#   FEATURE_PATTERN   which feature files to run (default examples/features/*.feature)
#   TS_SPEC_COMMAND   how to invoke the CLI; setting it skips the build and runs this
#                     instead (default: node dist/main.js, built by this script)
#
# Exits with ts-spec's own exit code: 0 all passed, 1 a scenario failed,
# 2 a usage or parse error — including the setup failures below.

set -euo pipefail

exampleDirectory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repositoryDirectory="$(dirname "$exampleDirectory")"
cd "$repositoryDirectory"

port="${PORT:-3000}"
baseUrl="http://localhost:${port}"
featurePattern="${FEATURE_PATTERN:-examples/features/*.feature}"
builtCommandFile="dist/main.js"
tsSpecCommand="${TS_SPEC_COMMAND:-node $builtCommandFile}"
serverLog="$(mktemp -t tsSpecExampleServer)"
serverProcessId=""

cleanup() {
  if [ -n "$serverProcessId" ] && kill -0 "$serverProcessId" 2>/dev/null; then
    kill "$serverProcessId" 2>/dev/null || true
    wait "$serverProcessId" 2>/dev/null || true
  fi
  rm -f "$serverLog"
}

trap cleanup EXIT
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM

# Build first, before anything is started: a broken build should fail immediately rather
# than after a backend is up. Skipped when TS_SPEC_COMMAND names a CLI to use instead.
if [ -z "${TS_SPEC_COMMAND:-}" ]; then
  echo "building the ts-spec command file"
  if ! bun run build; then
    echo "error: the build failed; no specs were run" >&2
    exit 2
  fi
  if [ ! -f "$builtCommandFile" ]; then
    echo "error: the build produced no ${builtCommandFile}" >&2
    exit 2
  fi
  echo
fi

# These specs need a backend that has just started. The class lives in memory and ids are
# never reused, so student-records.feature only holds against a fresh process: reusing a
# server someone else started would report a confusing scenario failure instead.
if curl --silent --fail --max-time 2 "${baseUrl}/health" >/dev/null 2>&1; then
  echo "error: something is already listening on ${baseUrl}" >&2
  echo "       these specs need a freshly started backend — stop it, or use PORT=3001" >&2
  exit 2
fi

echo "starting the example backend on ${baseUrl}"
PORT="$port" node examples/backend/src/server.ts >"$serverLog" 2>&1 &
serverProcessId=$!

serverIsReady=""
for _ in $(seq 1 50); do
  if ! kill -0 "$serverProcessId" 2>/dev/null; then
    break
  fi
  if curl --silent --fail --max-time 1 "${baseUrl}/health" >/dev/null 2>&1; then
    serverIsReady="yes"
    break
  fi
  sleep 0.2
done

if [ -z "$serverIsReady" ]; then
  echo "error: the backend never answered ${baseUrl}/health within 10 seconds" >&2
  echo "       (running it from source needs Node 22.18 or newer)" >&2
  echo "--- backend output ---" >&2
  cat "$serverLog" >&2
  exit 2
fi

echo "running ${featurePattern} against ${baseUrl}"
echo

# Unquoted on purpose: TS_SPEC_COMMAND carries its own arguments (`bun run src/main.ts`).
# The pattern stays quoted so ts-spec expands the glob itself, in the order it documents.
set +e
$tsSpecCommand "$featurePattern" --base-url "$baseUrl" "$@"
tsSpecExitCode=$?
set -e

exit "$tsSpecExitCode"
