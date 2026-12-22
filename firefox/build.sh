#!/bin/bash
# Builds Velm. Extra words go to mach: build.sh faster
set -o pipefail
export DISABLE_TELEMETRY=1
cd "${VELM_SOURCE:-/c/mozilla-source/velm}" || exit 1
./mach --no-interactive build "$@"
