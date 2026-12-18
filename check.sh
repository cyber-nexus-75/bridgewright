#!/usr/bin/env bash
# Checks for The Bridgewright. No display required.
#
#   ./check.sh              engine invariants, then the UI smoke test
#   ./check.sh playtest     pacing report (the bot builds the crossing for you)
#   ./check.sh serve        serve the game on http://localhost:8080
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

case "${1:-test}" in
  test)
    node "$here/tests/run_tests.js"
    if [ -d "$here/node_modules/jsdom" ]; then
      echo
      node "$here/tests/ui_smoke.js"
    else
      echo
      echo "(jsdom not installed, so the UI smoke test is skipped — run: npm install)"
    fi
    ;;
  playtest)
    shift
    exec node "$here/tools/playtest.js" "$@"
    ;;
  serve)
    exec python3 -m http.server 8080 --directory "$here"
    ;;
  *)
    echo "usage: ./check.sh [test|playtest [minutes] [--curve] [--cross]|serve]" >&2
    exit 2
    ;;
esac
