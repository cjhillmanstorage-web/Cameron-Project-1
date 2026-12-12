#!/usr/bin/env bash
# One-step deploy for macOS and Linux: installs what's needed, signs you in to Cloudflare
# (a browser window opens the first time), uploads the game and checks it works.
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "1/4  Checking Node.js (22.12 or newer)"
if ! command -v node >/dev/null 2>&1 || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)'; then
  if command -v brew >/dev/null 2>&1; then
    echo "Installing Node.js with Homebrew…"; brew install node
  else
    echo "Node.js 22.12 or newer is needed. Install the LTS version from https://nodejs.org, then run this again."; exit 1
  fi
fi
node --version

say "2/4  Installing the deploy tool (wrangler)"
npm install --no-fund --no-audit --loglevel=error

say "3/4  Signing in to Cloudflare"
WHO=$(npx wrangler whoami 2>&1 || true)
if grep -qi "not authenticated" <<<"$WHO"; then
  echo "A browser window will open. Sign in (or create a free account) and choose Allow."
  npx wrangler login
fi
(npx wrangler whoami 2>&1 || true) | grep -iE "logged in|associated with" | head -2 || true

say "4/4  Uploading the game"
# Not piped, so wrangler can ask its first-time questions (such as choosing your workers.dev name).
LOG="$(mktemp -d)/deploy.log"   # wrangler writes its log to a path ending in .log
WRANGLER_LOG_PATH="$LOG" npx wrangler deploy || { rm -f "$LOG"; echo "The upload failed: see the messages above."; exit 1; }
URL=$(grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' "$LOG" | tail -1 || true)
rm -f "$LOG"
if [ -z "$URL" ]; then
  echo "Deployed, but I couldn't find the address above. Look for a line with workers.dev, or check the Cloudflare dashboard (Workers & Pages)."; exit 0
fi
sleep 5
node scripts/check.js "$URL" || { echo "If this is your first deploy, the address can take a minute to start working. Run: node scripts/check.js $URL"; exit 1; }
if command -v open >/dev/null 2>&1; then open "$URL"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1 || true; fi
