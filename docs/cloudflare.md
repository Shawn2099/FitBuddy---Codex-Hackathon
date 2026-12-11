# FitBuddy on Cloudflare (free plan)

The whole app runs on Cloudflare's **Workers Free** plan. Nothing here needs a paid plan, and on the free plan
Cloudflare never bills you: if a daily limit is hit, requests fail until the next day (UTC).

| Piece | On the laptop | On Cloudflare |
|---|---|---|
| App files (`dist/`) | Vite / Express | Workers static assets (free, unlimited) |
| API (`server/app.js`) | `node server.js` | `worker/index.js` (Express via `nodejs_compat`) |
| Data (`data/*.json`) | files | D1 table `kv` (free: 5 GB, 5M reads and 100k writes a day) |
| Buddy call + 15 s heartbeat | `setInterval` | Cron trigger every minute, 4 beats 15 s apart |
| Web Push | `server/webpush.js` (WebCrypto) | same |
| Voice previews | made with ffmpeg + GPT-Live | MP3s copied from `data/voice-previews/` at deploy |

Free plan limits that matter: 100,000 Worker requests a day (the heartbeat uses about 1,440, a busy day of use a few
thousand), and **10 ms of CPU per request**. Waiting on OpenAI costs no CPU, but parsing a very large upload does: if the
sports coach upload (up to 18 frames) fails with error 1102, send fewer or smaller frames.

## One-time setup

1. `npx wrangler login` (opens the browser; use your free Cloudflare account).
2. `npm run cf:setup` creates the D1 database, writes its id into `wrangler.jsonc` and creates the table.
3. Set the passcode secret (the command asks for the value; it never goes in git):
   ```sh
   npx wrangler secret put FITBUDDY_PIN        # 6-8 digits, the passcode for your link
   ```
   Without `FITBUDDY_PIN` the Worker refuses every request.
   Do **not** set `OPENAI_API_KEY` here unless you want to pay for everyone's AI use (see "Bring your own key").
   Optional: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GATE_SECRET`.
4. `npm run cf:deploy` builds, deploys and prints your URL, like `https://fitbuddy.<you>.workers.dev`.
5. Put that URL in `wrangler.jsonc` under `vars` as `"PUBLIC_URL"` and deploy again (partner links, the ChatGPT
   connector URL and the Google sign-in redirect use it).
6. Optional, once: `npm run cf:seed` copies this laptop's shared data (push keys, custom voices, places cache) into D1.
   Personal data is not copied: it belongs to a browser (see "Each person's own data").

On the phone: open the URL, enter the passcode, Add to Home screen, then turn the notification buddy on again
(the subscription belongs to the new address).

## Each person's own data

There are no accounts. The first visit gives each browser a random, unguessable id in an HttpOnly cookie (`fb_uid`,
one year), and everything the server keeps for that person lives under `users/<id>/` in D1:
today's sync snapshot (what ChatGPT sees), the partner link and its messages, the ChatGPT connector token
(`GET /api/mcp/url` gives each person their own connector URL) and the Google Health connection.

- Clearing the site's data (or a new browser or phone) starts a new, empty person; the app's own history lives in
  that browser anyway.
- Public links find their owner through `idx/partner/<token>` and `idx/mcp/<token>`, so a friend who also uses
  FitBuddy still sees the right person.
- Shared by everyone: push keys (VAPID), notification subscriptions (one per phone, holding only that phone's nudge
  state), the places cache, custom voices, the passcode and its wrong-try counter.
- Each request loads only the shared rows plus that person's rows from D1.
- On the laptop, the first browser after the upgrade takes over the old single-user `data/*.json` once.

## Bring your own key (OpenAI)

Each user enters their own OpenAI API key in Settings. The key is kept only in that browser (localStorage),
sent over HTTPS in the `X-OpenAI-Key` header with each AI request, used for that one call to OpenAI, and never stored
or logged by the server. So every user pays for their own AI use, and nobody spends yours.

- No key: AI routes answer `401 {"code":"no_key"}`. Key OpenAI refuses: `401 {"code":"bad_key"}`.
- Settings can test a key with `GET /api/key/check` (`{ok:true}`, or 400 when OpenAI rejects it).
- `/api/health` reports `serverKey: true` only when the server has its own `OPENAI_API_KEY` (the laptop's `.env`);
  then users without a key fall back to it. On Cloudflare leave it unset.
- The header is only honoured on same-origin requests, so another site cannot make a visitor's browser use their key here.

## Keep the bill at zero

- Cloudflare: stay on the Workers Free plan (do not add a payment method for Workers Paid). Free never overcharges.
- OpenAI is the only thing that costs money, and with bring-your-own-key it is each user's own bill. Tell users to set a
  monthly budget limit on their OpenAI project (platform.openai.com, Settings, Limits). The passcode gate still guards
  every route; its hint is off on Cloudflare (`FITBUDDY_PIN_HINT=1` turns it on: only for a demo).

## Everyday

- Deploy after changes: `npm run cf:deploy`
- Try the Worker locally: put `FITBUDDY_PIN=...` in `.dev.vars` (add `OPENAI_API_KEY=...` only to test the server-key fallback), then `npm run cf:dev`
- Logs: `npx wrangler tail`
- The laptop mode (`./start.sh`, `npm run dev`) still works as before.
