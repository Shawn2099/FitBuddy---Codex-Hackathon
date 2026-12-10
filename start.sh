#!/usr/bin/env bash
# Double-click start for FitBuddy: starts the server (unless it is already running) and opens the browser.
# Close this terminal window (or press Ctrl+C) to stop the server.
cd "$(dirname "$(readlink -f "$0")")" || exit 1

# Desktop launchers don't load your shell profile, so find Node from nvm ourselves.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

PORT="${PORT:-3000}"
URL="http://localhost:$PORT"
# Desktop app (window + borderless desktop buddy) when Electron is installed, else the browser.
open_app() {
  [ -n "$NO_OPEN" ] && return
  if [ -x node_modules/.bin/electron ]; then
    # $1 = detach: keep the app open after this terminal closes (server already running elsewhere).
    if [ "$1" = detach ]; then
      FITBUDDY_URL="$URL" setsid -f node_modules/.bin/electron --ozone-platform=x11 desktop/main.cjs >/dev/null 2>&1
    else
      FITBUDDY_URL="$URL" node_modules/.bin/electron --ozone-platform=x11 desktop/main.cjs >/dev/null 2>&1 &
    fi
  else
    xdg-open "$URL" >/dev/null 2>&1 &
  fi
}

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js was not found. Install it (https://nodejs.org) and try again."
  read -rp "Press Enter to close"
  exit 1
fi

if curl -fs "$URL/api/health" >/dev/null 2>&1; then
  echo "FitBuddy is already running at $URL"
  open_app detach
  sleep 2
  exit 0
fi

[ -d node_modules ] || npm install

echo "Building FitBuddy..."
npm run build --silent >/dev/null || { echo "Build failed."; read -rp "Press Enter to close"; exit 1; }
echo "Starting FitBuddy at $URL ..."
echo "Phone / other devices: use the https link + QR code printed below (same Wi-Fi)."
echo "Close this window or press Ctrl+C to stop."
# Open the browser once the server answers.
(
  for _ in $(seq 60); do
    curl -fs "$URL/api/health" >/dev/null 2>&1 && { open_app; exit 0; }
    sleep 1
  done
) &
PORT="$PORT" NODE_ENV=production node server.js
