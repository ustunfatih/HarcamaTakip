#!/bin/bash
# Configure the Mac Mini relay and non-contact Vercel production variables.
# Run this on the Mac Mini after `vercel login`. It never prints secret values.

set -euo pipefail

PROJECT_NAME="harcama-takip"
TEAM_SLUG="fatihs-projects-04caed91"
RELAY_URL="https://relay.ustunfatih.com"
REPORT_LINK_BASE_URL="https://butce.ustunfatih.com"
REPORT_LINK_TTL_SECONDS="604800"

if ! command -v vercel >/dev/null 2>&1; then
  echo "Vercel CLI is required. Install it with: npm install --global vercel"
  exit 1
fi
if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL is required to generate secrets."
  exit 1
fi
if ! vercel whoami >/dev/null 2>&1; then
  echo "Vercel CLI is not authenticated. Run: vercel login"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

if [ ! -f .vercel/project.json ]; then
  vercel link --yes --project "$PROJECT_NAME" --scope "$TEAM_SLUG"
fi

add_env() {
  local name="$1"
  local value="$2"
  local sensitive="${3:-false}"

  # Replace only the specific variable being configured. The command is
  # intentionally narrow so unrelated production variables are untouched.
  yes | vercel env rm "$name" production >/dev/null 2>&1 || true
  if [ "$sensitive" = true ]; then
    printf '%s' "$value" | vercel env add "$name" production --sensitive >/dev/null
  else
    printf '%s' "$value" | vercel env add "$name" production >/dev/null
  fi
}

RELAY_AUTH_TOKEN="$(openssl rand -hex 32)"
REPORT_LINK_SECRET="$(openssl rand -hex 32)"
export RELAY_AUTH_TOKEN

# The installer writes RELAY_AUTH_TOKEN into the LaunchAgent and verifies the
# local health endpoint before returning.
"$PROJECT_DIR/mac-relay/install.sh"

add_env "RELAY_URL" "$RELAY_URL"
add_env "RELAY_AUTH_TOKEN" "$RELAY_AUTH_TOKEN" true
add_env "REPORT_LINK_SECRET" "$REPORT_LINK_SECRET" true
add_env "REPORT_LINK_BASE_URL" "$REPORT_LINK_BASE_URL"
add_env "REPORT_LINK_TTL_SECONDS" "$REPORT_LINK_TTL_SECONDS"

unset RELAY_AUTH_TOKEN REPORT_LINK_SECRET
if command -v pbcopy >/dev/null 2>&1; then pbcopy </dev/null; fi

echo "✅ Relay and non-contact Vercel production variables configured."
echo "Next: add REPORT_CONTACTS_JSON in Vercel, deploy the current branch, and run the staged owner test."
