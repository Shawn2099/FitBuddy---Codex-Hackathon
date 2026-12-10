#!/usr/bin/env bash
# Download the official static cloudflared binary (Linux amd64) into ~/.local/bin, no sudo needed.
# It gives the phone a real https://*.trycloudflare.com address, which the notification buddy needs.
set -e
DEST="$HOME/.local/bin/cloudflared"
if [ -x "$DEST" ] || command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared is already installed: $(command -v cloudflared || echo "$DEST")"
  exit 0
fi
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ;;
  *) echo "This script only fetches linux-amd64. Install cloudflared for your system: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"; exit 1 ;;
esac
mkdir -p "$HOME/.local/bin"
TMP="$DEST.part"
echo "Downloading cloudflared to $DEST ..."
curl -fL --progress-bar -o "$TMP" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
chmod +x "$TMP"
mv "$TMP" "$DEST"
"$DEST" --version
