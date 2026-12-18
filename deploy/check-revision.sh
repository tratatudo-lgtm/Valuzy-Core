#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[[ $(git branch --show-current) == main ]] || { echo 'Usar main' >&2; exit 1; }
[[ -z $(git status --porcelain) ]] || { echo 'Alterações locais pendentes' >&2; exit 1; }
git fetch origin main >&2
revision=$(git rev-parse HEAD)
[[ "$revision" == "$(git rev-parse origin/main)" ]] || { echo 'GitHub e VPS divergentes' >&2; exit 1; }
printf '%s\n' "$revision"
