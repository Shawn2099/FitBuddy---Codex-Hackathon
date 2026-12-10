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

# Notification buddy needs a real https address: a Cloudflare quick tunnel gives the phone one.
CF="$(command -v cloudflared || true)"
[ -z "$CF" ] && [ -x "$HOME/.local/bin/cloudflared" ] && CF="$HOME/.local/bin/cloudflared"
NAMED_TUNNEL="${FITBUDDY_TUNNEL_CONFIG:-$HOME/.cloudflared/fitbuddy.yml}"
[ -f "$NAMED_TUNNEL" ] && export PUBLIC_URL="${PUBLIC_URL:-https://fitbuddy.innoviztatechnologies.com}"
TUNNEL_LOG="$(mktemp)"
TUNNEL_PID=""
cleanup() {
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null
  rm -f "$TUNNEL_LOG"
}
trap cleanup EXIT
if [ -n "$CF" ]; then
  (
    for _ in $(seq 60); do
      curl -fs "$URL/api/health" >/dev/null 2>&1 && break
      sleep 1
    done
    if [ -f "$NAMED_TUNNEL" ]; then
      # Permanent address on our own domain (see ~/.cloudflared/fitbuddy.yml).
      "$CF" tunnel --no-autoupdate --config "$NAMED_TUNNEL" run >"$TUNNEL_LOG" 2>&1 &
    else
      "$CF" tunnel --no-autoupdate --url "$URL" >"$TUNNEL_LOG" 2>&1 &
    fi
    CFPID=$!
    trap 'kill "$CFPID" 2>/dev/null' TERM EXIT
    for _ in $(seq 60); do
      if [ -f "$NAMED_TUNNEL" ]; then
        grep -q "Registered tunnel connection" "$TUNNEL_LOG" && TURL="$PUBLIC_URL" || TURL=""
      else
        TURL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -1)"
      fi
      if [ -n "$TURL" ]; then
        echo
        echo "Phone (works anywhere, real https): $TURL"
        node -e 'require("qrcode-terminal").generate(process.argv[1], { small: true })' "$TURL"
        PIN="${FITBUDDY_PIN:-$(cat data/pin.txt 2>/dev/null)}"
        [ -n "$PIN" ] && echo "Passcode for that link: $PIN   (also shown in FitBuddy Settings on this laptop)"
        echo "Open this on your phone and Add to Home screen for the notification buddy"
        break
      fi
      sleep 1
    done
    wait "$CFPID"
  ) &
  TUNNEL_PID=$!
else
  echo "For the notification buddy on your phone you need a real https link: run tools/get-cloudflared.sh once, then start again."
fi

PORT="$PORT" NODE_ENV=production node server.js
