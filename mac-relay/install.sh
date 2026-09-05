#!/bin/bash
# ──────────────────────────────────────────────────────────────────────────────
# HarcamaTakip iMessage Relay — macOS Setup Script
#
# This script:
#   1. Installs the macOS Launch Agent for the relay server
#   2. Guides you through granting Messages.app permissions
#
# Cloudflare Tunnel is installed and managed separately from this script.
#
# Prerequisites:
#   - Node.js 18+ installed
#   - Cloudflare Tunnel configured (cloudflared)
#   - RELAY_AUTH_TOKEN set
#
# Usage:
#   chmod +x mac-relay/install.sh
#   ./mac-relay/install.sh
# ──────────────────────────────────────────────────────────────────────────────

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PLIST_DIR="$HOME/Library/LaunchAgents"
RELAY_PLIST="com.harcamatakip.relay.plist"

echo "╔══════════════════════════════════════════════╗"
echo "║  HarcamaTakip iMessage Relay — Setup         ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Please install Node.js 18+ first."
  exit 1
fi
NODE_BIN="$(command -v node)"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "❌ Node.js 18+ is required; found $(node --version)."
  exit 1
fi
echo "✅ Node.js $(node --version) found"

# Check RELAY_AUTH_TOKEN
if [ -z "${RELAY_AUTH_TOKEN:-}" ] || [ "$RELAY_AUTH_TOKEN" = "CHANGE_ME" ] || [ "${#RELAY_AUTH_TOKEN}" -lt 32 ]; then
  echo "❌ RELAY_AUTH_TOKEN is missing, too short, or still uses the placeholder."
  echo "   Generate it on this Mac, export it, then run the installer again."
  echo "   Example: export RELAY_AUTH_TOKEN=\"\$(openssl rand -hex 32)\""
  exit 1
fi

# Escape values before placing them in XML. The token is normally hex, but the
# installer should remain safe if an operator uses another random secret.
xml_escape() {
  printf '%s' "$1" | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g; s/"/\&quot;/g; s/'"'"'/\&apos;/g'
}

XML_SCRIPT_DIR="$(xml_escape "$SCRIPT_DIR")"
XML_NODE_BIN="$(xml_escape "$NODE_BIN")"
XML_RELAY_TOKEN="$(xml_escape "$RELAY_AUTH_TOKEN")"

# Create LaunchAgents directory if needed
mkdir -p "$PLIST_DIR"

# Generate the Launch Agent plist
cat > "$PLIST_DIR/$RELAY_PLIST" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.harcamatakip.relay</string>
  <key>ProgramArguments</key>
  <array>
    <string>${XML_NODE_BIN}</string>
    <string>${XML_SCRIPT_DIR}/server.js</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${XML_SCRIPT_DIR}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>RELAY_AUTH_TOKEN</key>
    <string>${XML_RELAY_TOKEN}</string>
    <key>RELAY_PORT</key>
    <string>3847</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>/tmp/harcama-relay.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/harcama-relay-error.log</string>
</dict>
</plist>
PLIST

chmod 600 "$PLIST_DIR/$RELAY_PLIST"

echo "✅ Launch Agent installed: $PLIST_DIR/$RELAY_PLIST"

# Load the agent
launchctl unload "$PLIST_DIR/$RELAY_PLIST" 2>/dev/null || true
launchctl load "$PLIST_DIR/$RELAY_PLIST"
echo "✅ Launch Agent loaded (starts automatically on login)"

# Give launchd a moment to start Node, then fail loudly if the health endpoint
# is not available. This prevents a successful-looking install when the agent
# is immediately restarting or cannot bind its port.
RELAY_HEALTHY=false
for _ in {1..10}; do
  if curl --silent --fail --max-time 1 http://127.0.0.1:3847/health >/dev/null 2>&1; then
    RELAY_HEALTHY=true
    break
  fi
  sleep 1
done

if [ "$RELAY_HEALTHY" != true ]; then
  echo "❌ Relay did not become healthy on http://127.0.0.1:3847"
  echo "   Recent stderr:"
  tail -20 /tmp/harcama-relay-error.log 2>/dev/null || true
  echo "   Recent stdout:"
  tail -20 /tmp/harcama-relay.log 2>/dev/null || true
  exit 1
fi
echo "✅ Relay health check passed"

echo ""
echo "── Permissions Checklist ──────────────────────────────"
echo ""
echo "macOS will prompt you to grant permissions when the relay"
echo "first tries to send an iMessage. You need to:"
echo ""
echo "  1. Open System Settings → Privacy & Security → Automation"
echo "  2. Allow the app that launches this agent (usually Node/Terminal) to control 'Messages'"
echo "  3. If prompted, also grant Accessibility access"
echo ""
echo "To test manually:"
echo "  osascript -e 'tell application \"Messages\" to get name'"
echo ""
echo "── Quick Test ─────────────────────────────────────────"
echo ""
echo "  curl http://localhost:3847/health"
echo ""
echo "── Cloudflare Tunnel ──────────────────────────────────"
echo ""
echo "Cloudflare Tunnel is managed separately from this relay."
echo ""
echo "  Public hostname: https://relay.ustunfatih.com"
echo "  Origin: http://127.0.0.1:3847"
echo "  Install/restart cloudflared using the command in Cloudflare Dashboard."
echo ""
echo "── Logs ───────────────────────────────────────────────"
echo "  stdout: /tmp/harcama-relay.log"
echo "  stderr: /tmp/harcama-relay-error.log"
echo ""
echo "✅ Setup complete!"
