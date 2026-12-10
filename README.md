# FitBuddy

**An accountability buddy for Kochi desk workers: it calls you once a day, asks what you actually did, and gets you to make one promise you can keep.**

Everyone has a free AI that knows what exercise to do. Nobody has one that fits it into your workday and watches you actually do it. FitBuddy is a wobble-head buddy that lives in your laptop and phone: it slips 1-minute "desk snacks" into your day (counted by your webcam), coaches home workouts through your phone camera, logs water, chai and snacks in one tap, and rings you for a daily check-in call where it holds you to your own promises, kindly and in Manglish.

Spec: [`FitBuddy PRD.md`](./FitBuddy%20PRD.md) | Designs: [`design/stitch/`](./design/stitch) | Pitch deck: [`design/pitch/FitBuddy-pitch.pdf`](./design/pitch/FitBuddy-pitch.pdf)

## What it does, and the OpenAI product behind each part

| Feature | What you get | OpenAI product |
| --- | --- | --- |
| Buddy check-in call | The buddy rings you, asks about your day, calls out what you skipped, and ends with ONE promise and a deadline. It remembers past calls. | **GPT-Live** voice over WebRTC (`src/coach/coach.js`, `POST /api/session`) |
| Live workout coaching | A voice coach that reacts to every rep ("7 of 10, kidu!") and form cue. You can talk to it mid-set (skip, reps left, log water). | **GPT-Live** over WebRTC with tool calls into the app |
| Meal snap | Photo of your plate in, calories and a kind comment out. | **Responses API** with vision (`POST /api/ai/meal`) |
| Daily verdict | Buddy's verdict on your day. The score itself is plain code; the model only writes the words. | **Responses API** (`POST /api/ai/verdict`) |
| Games coach | Share 30 s of your football or badminton game, get 3 fixes in plain words, plus a reference picture of the fix. | **Responses API** vision, and the **image model** for the reference (`/api/ai/coach`, `/api/ai/coach/reference`) |
| Future you | Your selfie aged forward 90 days of streak. | **Image model** with image edit (`POST /api/ai/future`) |
| Share cards | A streak and score poster you can post. | **Image model** (`POST /api/ai/card`) |
| FitBuddy inside ChatGPT | "Log 2 chai to FitBuddy", "how's my streak?", with a card widget. | **Apps SDK** ChatGPT app over **MCP** (`server/mcp.js`) |
| Buddy nudges | Water, move and call reminders, plus Water +1 / Snack +1 buttons in the notification. | **Web Push** (standard browser push, `server/push.js`) |

Also in the app: desk mode (shoulder shrugs, overhead arm raises, neck tilts, seated twists and side bends, chest opener, chair stands), home mode (squats, sit-ups, push-ups), XP, HP and streaks, a map of nearby gyms, parks and turfs, an invite-a-friend accountability partner page, and a Progress and Profile tab.

Training math, plan rules, rep counting and form checks are deterministic code (`src/plan`, `src/reps`, `src/ai/score.js`). The AI phrases things; it never decides sets, reps or safety.

## Architecture

```
Browser (Vite + plain JS PWA, Tailwind, Lexend)
  MediaPipe PoseLandmarker in the browser  ->  rep engine + form rules (plain JS)
  localStorage                             ->  profile, XP, logs, promises, memory
        |
        |  HTTPS (phone: Cloudflare quick tunnel)
        v
Express server (server.js)
  serves the built app
  POST /api/session   mints the GPT-Live WebRTC session (key stays here)
  /api/ai/*           meal, verdict, card, future, coach  -> OpenAI APIs
  /mcp                ChatGPT app (Apps SDK, MCP tools + widget)
  /api/push, /api/sync, /api/partner, /api/memory
  data/*.json         small server files (sync snapshot, push keys, tokens)
```

- **The OpenAI API key lives only on the server** (`OPENAI_API_KEY` in `.env`). The browser never sees it; every OpenAI call goes through the server.
- Pose detection runs on the device. Rep counting is a small state machine (`src/reps/engine.js`) fed by one metric per exercise (`src/reps/exercises.js`), with calibration on your rest pose.
- Key folders: `src/screens/` (one file per screen), `src/templates/` (HTML templates ported from `design/stitch/`), `src/state/` (XP, streaks, promises, memory, pure functions), `src/coach/coach.js` (voice), `server/` (API routes, MCP, push, PIN gate).

## Run it locally

```bash
npm install
cp .env.example .env     # set OPENAI_API_KEY; without it the buddy talks with browser speech and local lines
./start.sh               # builds, starts the server on http://localhost:3000, opens the app
```

`npm run dev` starts only the server (no browser, no tunnel). Optional `.env` overrides for the models are listed in `.env.example`.

### On your phone (camera needs HTTPS)

`start.sh` starts a Cloudflare quick tunnel when `cloudflared` is installed (run `tools/get-cloudflared.sh` once to fetch it into `~/.local/bin`, no sudo). It prints a `https://....trycloudflare.com` link and a QR code. Open it on the phone in Chrome (Android) or Safari (iPhone) and choose Add to Home screen.

Or run the tunnel yourself: `cloudflared tunnel --url http://localhost:3000`.

On the same Wi-Fi the server also listens on `https://<laptop-ip>:3443` with a self-signed certificate (accept the one-time warning; `HTTPS_PORT=0` turns it off). Notifications need the real tunnel link, not the `:3443` address.

Requests that arrive through the public tunnel need a passcode (the server prints it on start, or set `FITBUDDY_PIN`). Localhost and LAN are open.

### Connect the ChatGPT app

1. Start the app and the tunnel. Set `PUBLIC_URL=https://<your-tunnel>` in `.env` and restart.
2. The server prints `ChatGPT connector URL (keep secret)`. Treat that URL like a password.
3. In ChatGPT add a custom MCP server (developer mode), paste the URL, set authentication to None.
4. In a new chat type `@FitBuddy` and try "log 2 chai to FitBuddy".

Tools: `log_item`, `get_today`, `make_promise`, `start_workout`. The app pushes a small snapshot to the server so ChatGPT can read it, and picks up logs made from ChatGPT while it is open.

### Connect Google Health (optional)

Lets the buddy see your steps, sleep, heart rate and active minutes (read only) and nudge you when the day was too sit-y. Until you add the keys, Settings > Google Health > Connect switches on clearly labelled "Sample data" (fake numbers for demos); real data replaces it once Google is connected.

1. Open the [Google Cloud console](https://console.cloud.google.com/) and use or create a project (the existing one is `fitbuddy-health-121114505`).
2. In APIs & Services, make sure the **Google Health API** is enabled (it already is on that project).
3. OAuth consent screen (Google Auth platform): user type **External**, publishing status **Testing**, and add your own Google account under **Test users**.
4. Data Access: add the read-only scopes for activity and fitness, sleep, and health metrics (heart rate).
5. Credentials: create an **OAuth client ID**, type **Web application**, with these authorized redirect URIs:
   - `https://fitbuddy.innoviztatechnologies.com/api/health-data/callback`
   - `http://localhost:3000/api/health-data/callback`
6. Put the client ID and secret in `.env` (and `PUBLIC_URL=https://fitbuddy.innoviztatechnologies.com` if you use the tunnel link), then restart the server:
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
7. In the app: Settings > Google Health > Connect, tick all the boxes on Google's screen. Your Google account must already be linked to Google Health (open the Fitbit or Google Health app once).

Tokens stay on the server in `data/google-health.json` (gitignored). Disconnect in Settings revokes them and deletes the file.

## 3-minute judge demo

Open the app with demo data: `http://localhost:3000/?demo=1` (or your tunnel link with `?demo=1`). It loads a week of history, a streak, promises and meals.

1. **0:00 Today.** Say the pitch line. Point at the single big next-step card and the wobble-head buddy.
2. **0:20 One-tap log.** Tap the buddy, tap Water, then Chai. The buddy answers kindly (no guilt).
3. **0:40 Desk snack.** Tap the next-step card, Start. Sit facing the laptop, wait for "Upper body found", tap Start. Do 3 or 4 shoulder shrugs: the counter ticks, the buddy bounces, the voice coach reacts to each rep. Tap Finish.
4. **1:15 Summary.** Show XP, form score and the streak.
5. **1:30 The call (the accountability core).** Buddy tab, Call my buddy now, Accept. Answer in your own words: say you skipped something. The buddy calls it out and asks for ONE promise with a deadline. Hang up and show the promise saved on the Buddy tab.
6. **2:10 Meal snap.** Buddy tab, Snap a meal, photograph a plate (or pick a photo). Calories and a comment appear.
7. **2:30 Day verdict and Future you.** Progress tab: today's score and the buddy's verdict. Then Buddy tab, Future you, make the 90-day picture.
8. **2:50 ChatGPT.** In ChatGPT: "log 2 chai to FitBuddy". The card appears, and FitBuddy shows "Logged from ChatGPT".

Backup if the camera or mic is blocked: the app shows a friendly fix screen with steps for your browser, a Try again button, and a no-camera workout option.

## Privacy

- Video is never uploaded raw. Pose detection runs in the browser; the voice coach only receives short text such as `rep 7 of 10, shoulder shrugs`.
- Frames, photos and voice do go to OpenAI when you use a feature that needs them: your microphone audio (GPT-Live calls), the meal photo, a few frames from a games-coach clip, your selfie (Future you). Nothing is sent until you start that feature.
- Your profile, progress, promises and call memory live in the browser's localStorage. The server keeps only small files in `data/` (sync snapshot, push subscriptions, tokens), which are not committed.
- `.env` and `data/` are never committed.

## Tests

```bash
npm test            # unit tests (Vitest): rep engine, exercises, plan rules, score, progress, promises...
npm run lint        # ESLint
npm run build       # production build
npm run test:e2e    # Playwright smoke of the main flow in Chrome with a fake camera
                    # (start the server first: PORT=3100 HTTPS_PORT=0 npm run dev, then node tests/e2e/smoke.mjs http://localhost:3100)
```

## Tuning the rep counter

Thresholds in `src/reps/exercises.js` (`activeAt` / `restAt`) are starting points; try each move in front of your own camera. Most desk moves calibrate on your rest pose for the first half second. Chair stands calibrate on your seated pose and need your hips and knees in view (tilt the laptop back or sit side-on).

## Credits

- Rep state machine generalised from [montasim/repstate](https://github.com/montasim/repstate) (MIT).
- MediaPipe setup and offline WASM copy adapted from [ShuyaoGao/pose-fitness-coach](https://github.com/ShuyaoGao/pose-fitness-coach) (MIT); models from Google MediaPipe (Apache-2.0).
- ChatGPT app structure follows [openai/openai-apps-sdk-examples](https://github.com/openai/openai-apps-sdk-examples) (MIT).
- Document Picture-in-Picture pattern after [kashav/chrome-ext-document-pip](https://github.com/kashav/chrome-ext-document-pip) (MIT); notification actions after [mad-bax-dev/Monitor-board](https://github.com/mad-bax-dev/Monitor-board) (MIT).
- [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC), Lexend and Material Symbols (OFL / Apache-2.0).
