#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
export VALUZY_REVISION
VALUZY_REVISION=$(bash deploy/check-revision.sh)
: "${VALUZY_ENV_FILE:?Set VALUZY_ENV_FILE}"
git archive HEAD | docker run --rm -i node:22-bookworm-slim bash -euc 'mkdir /work; cd /work; tar -xf -; npm ci; npm run typecheck; npm test; npm run build'
[[ "$VALUZY_REVISION" == "$(bash deploy/check-revision.sh)" ]] || exit 1
docker compose -f compose.yaml -f compose.revision.yaml build
printf 'Imagens compiladas para %s; serviços não reiniciados.\n' "$VALUZY_REVISION"
