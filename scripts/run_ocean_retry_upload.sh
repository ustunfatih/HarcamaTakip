#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

PYTHON_BIN="${PYTHON_BIN:-python3}"
if [[ -x "$REPO_ROOT/.venv/bin/python" ]]; then
  PYTHON_BIN="$REPO_ROOT/.venv/bin/python"
fi

"$PYTHON_BIN" "$REPO_ROOT/scripts/upload_youtube_manifest.py" \
  --manifest "$REPO_ROOT/automation/output/ocean_manifest_valid.csv" \
  --client-secret "$REPO_ROOT/automation/.secrets/client_secret.json" \
  --token-path "$REPO_ROOT/automation/.secrets/token_work_channel.json" \
  --state-path "$REPO_ROOT/automation/.secrets/ocean_upload_state.json" \
  --resume-latest \
  --start-row 32
