#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
export VALUZY_REVISION=$(bash deploy/check-revision.sh)
: "${VALUZY_ENV_FILE:?Set VALUZY_ENV_FILE}"
npm run typecheck
npm test
npm run build
[[ "$VALUZY_REVISION" == "$(bash deploy/check-revision.sh)" ]] || exit 1
docker compose -f compose.yaml -f compose.revision.yaml build
printf 'Imagens compiladas para %s; serviços não reiniciados.\n' "$VALUZY_REVISION"
