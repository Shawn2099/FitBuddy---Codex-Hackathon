# FitBuddy

A pet-style AI fitness buddy for busy people. **Desk mode** slips 1-minute "desk snacks" into your workday, counted by your laptop webcam. **Home mode** coaches squats and push-ups through your phone camera. Tap your wobble-head buddy to log water, chai or a snack in one click. Plans are picked from your own data by plain rules; the voice coach (GPT-Live) only phrases them.

Spec: [`FitBuddy PRD.md`](./FitBuddy%20PRD.md) · Designs: [`design/stitch/`](./design/stitch)

## Run it (laptop)

```bash
npm install
cp .env.example .env      # add OPENAI_API_KEY to turn on the GPT-Live voice coach (optional)
npm run dev               # http://localhost:3000
```

Or double-click **FitBuddy** on the Desktop (runs `./start.sh`): it starts the server in a terminal window and opens the FitBuddy desktop app: the app window plus your buddy standing on the desktop with no window around it (`npm run desktop`). Drag the buddy to move it, tap its head to log water or chai, right-click for the menu. Close the terminal to stop the server.

Without a key, the coach speaks local Manglish lines with the browser's speech synthesis.

## Open it on the phone or any device on your Wi-Fi

The server also listens on `https://<laptop-ip>:3443` with a self-signed certificate made on first start (`.cert/`, not committed). The terminal prints the link and a QR code. On each device, accept the one-time "not private" warning (Advanced → Proceed); the camera then works. If a device can't connect, allow the port on the laptop firewall: `sudo ufw allow 3443/tcp`. `HTTPS_PORT=0` turns this off.

## Or from anywhere (tunnel)

The camera needs HTTPS on a phone, so expose the laptop with a Cloudflare quick tunnel:

```bash
cloudflared tunnel --url http://localhost:3000
```

Open the printed `https://….trycloudflare.com` link on the phone (Chrome), then **Add to Home screen** to install it. The same link works for PWABuilder if you want an APK.

## Buddy in your phone's notification shade

`start.sh` starts a Cloudflare quick tunnel automatically when `cloudflared` is installed (run `tools/get-cloudflared.sh` once to fetch it into `~/.local/bin`, no sudo) and prints the `https://….trycloudflare.com` link with a QR code. Open it on the phone in Chrome and **Add to Home screen**. Then turn on **Settings → Buddy in notifications** (or tap **Nudge me** on Today) and allow notifications. A silent notification stays in the shade with your counts (`💧 4/8 · ☕ 2 · 🍪 1`); its **Water +1** and **Snack +1** buttons log without opening the app, and tapping it opens quick log. Web notifications cannot be truly pinned: if you swipe it away it comes back, but Android may still hide it if Chrome is killed, and the tunnel URL changes on every start. Notifications do not work on the self-signed `:3443` address.

## Use FitBuddy in ChatGPT

FitBuddy is also a ChatGPT app: an MCP server at `/mcp` (`server/mcp.js`) with four tools and a FitBuddy card widget. Say "log 2 chai to FitBuddy" or "how's my FitBuddy streak?" in ChatGPT and the card appears.

- `log_item {item, count}` (water, chai, snack, fruit, meal, walk), `get_today`, `make_promise {text, due}`, `start_workout {mode}` (returns a link to the app).
- Your data lives in the browser, so the app pushes a small snapshot to the server (`/api/sync/snapshot`, stored in `data/fitbuddy.json`) and picks up logs made from ChatGPT every 20 s while it is open (toast: "Logged from ChatGPT: 2 chai"). Keep FitBuddy open on a device, or open it later: queued logs are applied then.

Connect it:

1. Start the app (`npm run dev`) and the tunnel (see "Or from anywhere"). Set `PUBLIC_URL=https://<your-tunnel>.trycloudflare.com` in `.env` (used for the printed URL and workout links), then restart.
2. The server prints `ChatGPT connector URL (keep secret): <PUBLIC_URL>/mcp/<token>`. The token is generated on first run and kept in `data/mcp-token.txt` (gitignored). Treat the URL like a password; delete the file and restart to rotate it.
3. In ChatGPT open the Plugins/Apps page (`chatgpt.com/plugins`; in older UIs Settings, Apps & Connectors, Advanced, Developer mode), choose Add custom MCP server (Create connector), name it FitBuddy, paste the URL, set authentication to None (the secret is in the URL; `Authorization: Bearer <token>` also works at plain `/mcp`), accept the warning and create it.
4. Start a new chat, type `@FitBuddy` (or enable it under the + menu) and try "log 2 chai to FitBuddy".

After you change tools or the widget, restart the server and press Refresh on the connection in ChatGPT. Test locally without ChatGPT: `npx @modelcontextprotocol/inspector` with Streamable HTTP and `http://localhost:3000/mcp/<token>`.

Widget and server structure follow [openai/openai-apps-sdk-examples](https://github.com/openai/openai-apps-sdk-examples) (MIT) and the Apps SDK docs.

## Checks

```bash
npm test          # unit tests: rep engine, exercises, plan engine, progress, badges
npm run lint
npm run build
npm run test:e2e  # with `npm run dev` running: full flow in Chrome with a fake camera
```

## How it fits together

```
server.js            Express + vite-express: serves the app, POST /api/session starts GPT-Live (key stays here)
src/reps/engine.js   deterministic rep counter: metric + thresholds + smoothing + lost-frame handling
src/reps/exercises.js desk metrics (shrugs, arm raises, neck tilts, side bends, twists, chest opener) + squats, push-ups
src/plan/plan.js     personalised plan rules (pain areas, sitting time, energy, history) and nudges
src/state/*.js       XP, HP, levels, streaks, quick log, badges (pure functions)
src/screens/*.js     onboarding, today, setup, workout, summary, my day, profile, settings, camera help
src/desk/            sitting clock + floating buddy (Document Picture-in-Picture)
src/coach/coach.js   GPT-Live over WebRTC, one text event per rep; browser speech fallback
public/sw.js         offline shell + notification buttons (Water +1, Snack +1, Start, Later)
```

Privacy: video and selfies stay on the device. Pose detection runs in the browser; only short text such as `rep 7 of 10 · shoulder shrugs` reaches the voice coach. Progress lives in the browser's localStorage.

## Tuning

Desk thresholds in `src/reps/exercises.js` are starting points. Try each move in front of your own webcam and adjust `activeAt` / `restAt`. Shrugs, neck tilts, side bends and twists calibrate on your rest pose for the first half second.

## Credits

- Rep state machine generalised from [montasim/repstate](https://github.com/montasim/repstate) (MIT).
- MediaPipe setup and offline WASM copy adapted from [ShuyaoGao/pose-fitness-coach](https://github.com/ShuyaoGao/pose-fitness-coach) (MIT).
- Face detector usage after [google-ai-edge/mediapipe-samples-web](https://github.com/google-ai-edge/mediapipe-samples-web) (Apache-2.0); models from Google MediaPipe (Apache-2.0).
- Document Picture-in-Picture pattern after [kashav/chrome-ext-document-pip](https://github.com/kashav/chrome-ext-document-pip) (MIT); notification actions after [mad-bax-dev/Monitor-board](https://github.com/mad-bax-dev/Monitor-board) (MIT).
- [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC), Lexend and Material Symbols (OFL / Apache-2.0).

## Passcode

Requests that arrive through the public Cloudflare tunnel (they carry `cf-connecting-ip` / `cf-ray`) need a PIN; localhost and LAN stay open. Set `FITBUDDY_PIN` (4 to 8 digits) or let the server make a random 6-digit one in `data/pin.txt`; it prints `Passcode for the public link: ...` on start. After a correct PIN a 30-day cookie is set; 5 wrong tries per IP per 10 minutes locks out. `/mcp`, `/api/health`, `/p/` and `/api/partner/` are not gated.
