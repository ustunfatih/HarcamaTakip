#!/bin/bash
# ──────────────────────────────────────────────────────────────────────────────
# HarcamaTakip iMessage Relay — macOS Setup Script
#
# This script:
#   1. Installs the macOS Launch Agent for the relay server
#   2. Installs the Cloudflare Tunnel Launch Agent
#   3. Guides you through granting Messages.app permissions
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

set -e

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
echo "✅ Node.js $(node --version) found"

# Check RELAY_AUTH_TOKEN
if [ -z "$RELAY_AUTH_TOKEN" ]; then
  echo ""
  echo "⚠️  RELAY_AUTH_TOKEN is not set."
  echo "   Please set it before starting the relay:"
  echo "   export RELAY_AUTH_TOKEN=your-secret-token"
  echo ""
fi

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
    <string>$(which node)</string>
    <string>${SCRIPT_DIR}/server.js</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${SCRIPT_DIR}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>RELAY_AUTH_TOKEN</key>
    <string>${RELAY_AUTH_TOKEN:-CHANGE_ME}</string>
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

echo "✅ Launch Agent installed: $PLIST_DIR/$RELAY_PLIST"

# Load the agent
launchctl unload "$PLIST_DIR/$RELAY_PLIST" 2>/dev/null || true
launchctl load "$PLIST_DIR/$RELAY_PLIST"
echo "✅ Launch Agent loaded (starts automatically on login)"

echo ""
echo "── Permissions Checklist ──────────────────────────────"
echo ""
echo "macOS will prompt you to grant permissions when the relay"
echo "first tries to send an iMessage. You need to:"
echo ""
echo "  1. Open System Settings → Privacy & Security → Automation"
echo "  2. Allow 'Terminal' (or your shell) to control 'Messages'"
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
echo "If not yet set up, install and configure Cloudflare Tunnel:"
echo ""
echo "  brew install cloudflare/cloudflare/cloudflared"
echo "  cloudflared tunnel login"
echo "  cloudflared tunnel create harcama-relay"
echo "  cloudflared tunnel route dns harcama-relay relay.yourdomain.com"
echo ""
echo "Then create ~/.cloudflared/config.yml:"
echo "  tunnel: <tunnel-id>"
echo "  credentials-file: ~/.cloudflared/<tunnel-id>.json"
echo "  ingress:"
echo "    - hostname: relay.yourdomain.com"
echo "      service: http://localhost:3847"
echo "    - service: http_status:404"
echo ""
echo "Start tunnel:"
echo "  cloudflared tunnel run harcama-relay"
echo ""
echo "── Logs ───────────────────────────────────────────────"
echo "  stdout: /tmp/harcama-relay.log"
echo "  stderr: /tmp/harcama-relay-error.log"
echo ""
echo "✅ Setup complete!"
