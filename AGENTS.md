# AGENTS.md

## Project
FitBuddy: AI fitness buddy (Codex hackathon). Two modes: Desk mode (laptop webcam, seated office micro-workouts) and Home mode (phone camera, full-body workouts), plus one-tap quick log (water, chai, snack...) by tapping the wobble-head buddy. Spec: `FitBuddy PRD.md`. Designs: `design/stitch/`.

## Stack (keep the backend simple)
- Frontend: Vite + plain JavaScript PWA, Tailwind, Lexend; screens ported from `design/stitch/`
- Pose: MediaPipe Tasks Vision PoseLandmarker in the browser; rep counting and form rules are plain JS
- Backend: one Express file on the laptop: serves the app, mints the OpenAI Realtime client token, small JSON API
- Data: one SQLite file (better-sqlite3); browser localStorage where enough
- Voice coach: OpenAI Realtime (GPT-Live) over WebRTC; API key stays on the server
- Hosting: the laptop (phone via Cloudflare tunnel), or Cloudflare Workers free plan: `worker/index.js` + static assets + D1 (`docs/cloudflare.md`). Server code must stay Worker-safe: no disk (use `server/store.js`), no timers or random values at import time. Server data is per browser (`fb_uid` cookie, `server/user.js`); users bring their own OpenAI key.
- Tests: Vitest for plan engine and rep logic; Playwright for the main flow

## Rules
- Hackathon speed: ship a working demo path first, polish second. Keep the main demo flow green at all times.
- Small commits on feature branches; never commit `.env*` or keys.
- Training/nutrition math and safety checks are deterministic code, not LLM output. See `fitness-coach-domain` skill.
- OpenAI is the AI backbone: photos, text and voice may be sent to OpenAI APIs (user decision, 2026-12-10). The API key never reaches the browser; all OpenAI calls go through the server.
- Before saying a task is done, run lint, typecheck and the relevant tests.

## Skills (in `.agents/skills/`, also linked at `.claude/skills/`)
Use the matching skill before starting that kind of work.
- Planning: `brainstorming`, `writing-plans`
- Domain: `fitness-coach-domain`
- UI: `frontend-design`, `taste-skill`, `web-design-guidelines`, `shadcn`, `web-artifacts-builder`
- React/Next: `react-best-practices`, `composition-patterns`
- AI: `openai-docs`
- Quality: `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `security-best-practices`
- Testing: `playwright`, `playwright-cli`, `webapp-testing`
- Ship: `vercel-deploy`, `gh-fix-ci`
- Pitch: `pptx`
- Meta: `skill-creator`

## MCP (project `.codex/config.toml`)
- `context7`: up-to-date library docs. `playwright`: drive the browser to verify UI. `supabase`: hosted Supabase MCP (OAuth via `codex mcp login supabase`).
- `openaiDeveloperDocs`: official OpenAI docs. `vercel`: deploys/logs/env (OAuth via `codex mcp login vercel`). `shadcn`: search/install components.
- Supabase and Vercel MCP/config are left over from the first plan and are not used (laptop hosting + SQLite).
