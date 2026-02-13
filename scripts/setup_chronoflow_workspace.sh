#!/usr/bin/env bash
set -euo pipefail

TARGET_ROOT="/Volumes/Mini/XCode"
TARGET_DIR="$TARGET_ROOT/ChronoFlow"
REPO_URL="https://github.com/ustunfatih/ChronoFlow.git"

mkdir -p "$TARGET_ROOT"
mkdir -p "$TARGET_DIR"

if [[ -d "$TARGET_DIR/.git" ]]; then
  echo "ChronoFlow already exists at $TARGET_DIR; syncing latest changes..."
  git -C "$TARGET_DIR" fetch --all --prune
  default_branch="$(git -C "$TARGET_DIR" remote show origin | sed -n '/HEAD branch/s/.*: //p')"
  default_branch="${default_branch:-main}"
  git -C "$TARGET_DIR" checkout "$default_branch"
  git -C "$TARGET_DIR" pull --ff-only origin "$default_branch"
  echo "Done. Local ChronoFlow workspace is ready at: $TARGET_DIR"
  exit 0
fi

if [[ -n "$(find "$TARGET_DIR" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  echo "Error: $TARGET_DIR exists but is not a git repository and is not empty."
  echo "Please empty the folder or move its contents, then rerun this script."
  exit 1
fi

echo "Cloning ChronoFlow into $TARGET_DIR..."
if git clone "$REPO_URL" "$TARGET_DIR"; then
  echo "Done. Local ChronoFlow workspace is ready at: $TARGET_DIR"
else
  echo "Clone failed. The folder was still created at: $TARGET_DIR"
  echo "If your network blocks GitHub access, rerun this script from a network that can reach github.com."
  exit 1
fi
