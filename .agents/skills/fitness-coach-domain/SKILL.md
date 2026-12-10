---
name: fitness-coach-domain
description: Domain knowledge for building the AI personal fitness coach web app — workout program design, progression, nutrition targets, safety rules, browser pose estimation (MediaPipe) for rep counting and form checks, wearable/activity data sources, and how to split work between on-device logic and the LLM coach. Use when designing features, data models, prompts, or UI that touch training, nutrition, exercise form, or health data.
---

# Fitness Coach Domain

Reference for product and engineering decisions in this app. Not medical advice; the app must not present itself as such.

## Core product loop

1. **Onboard**: goal (fat loss / muscle / strength / endurance / sport-specific / general health), experience level, days per week, session length, equipment, injuries/limitations, age, sex (optional), height, weight.
2. **Plan**: generate a weekly program (structured JSON, not free text) from the profile.
3. **Train**: guided session; log sets × reps × load × RPE; optional camera form check.
4. **Review**: adherence, volume trends, PRs, coach feedback.
5. **Adapt**: progress or deload next week based on logged data.

## Program design rules (deterministic — code them, do not leave to the LLM)

- Beginner: full body 2–3×/week. Intermediate: upper/lower or push/pull/legs 3–5×/week.
- Weekly sets per muscle group: ~10–20 hard sets for hypertrophy; beginners start at the low end.
- Rep ranges: strength 3–6, hypertrophy 6–12 (up to 30 works near failure), endurance 15+.
- Effort: most sets at RPE 7–9 (1–3 reps in reserve).
- Progression: double progression — hit top of rep range on all sets → add load (≈2.5–5% upper, 5–10% lower body).
- Deload every 4–8 weeks or when performance drops two sessions in a row: cut volume ~40–50%.
- Cardio: WHO baseline 150–300 min moderate or 75–150 min vigorous per week plus 2+ strength days.

## Nutrition (estimates; show as ranges)

- BMR: Mifflin–St Jeor. Men `10W + 6.25H − 5A + 5`, women `10W + 6.25H − 5A − 161` (W kg, H cm, A years).
- TDEE = BMR × activity (1.2 sedentary … 1.9 very active).
- Fat loss: −300 to −500 kcal/day. Muscle gain: +200 to +300 kcal/day.
- Protein 1.6–2.2 g/kg/day. Fat ≥ 0.6 g/kg. Carbs fill the rest.

## Safety guardrails (enforce in code and in the system prompt)

- Show a PAR-Q style screening at onboarding; if any answer is yes (chest pain, dizziness, heart condition, pregnancy, recent surgery) → recommend seeing a clinician before training and keep plans conservative.
- Never diagnose injuries; pain beyond normal muscle soreness → stop the exercise, suggest a professional.
- No calorie targets below ~1200 (women) / ~1500 (men) kcal; do not coach users who show eating-disorder signals — show support resources instead.
- Minors: require guardian consent or block.
- Health data is sensitive: store minimal data, use Supabase RLS per user, never send camera frames to a server unless the user opts in.

## Pose estimation (form check / rep counting)

- Use **MediaPipe Tasks Vision `PoseLandmarker`** (`@mediapipe/tasks-vision`) in the browser, `runningMode: "VIDEO"`, ~33 landmarks with x, y, z, visibility.
- Run on-device; process frames in `requestAnimationFrame`; skip frames if inference is slower than the camera.
- Joint angle at B from points A-B-C: `angle = |atan2(Cy−By, Cx−Bx) − atan2(Ay−By, Ax−Bx)|` in degrees, folded to 0–180.
- Rep counter = state machine with hysteresis, e.g. squat: knee angle < ~90° → `down`; > ~160° → `up`; count on down→up. Smooth angles (EMA, α≈0.3) and ignore landmarks with visibility < 0.5.
- Form cues (examples): squat depth (hip below knee), knee valgus (knee x inside ankle x), push-up hip sag (shoulder-hip-ankle angle < ~160°), torso lean.
- Call the LLM **only** for coaching text on a sustained error (≥ ~2 s or N reps), never per frame. Speak cues with the Web Speech API (`speechSynthesis`).
- Camera needs HTTPS (or localhost) and a permission prompt with a clear privacy note.

## LLM coach design

- LLM produces **structured output** (JSON schema / zod) for plans; validate, then apply the deterministic rules above as a post-check.
- Give the model the user profile, last 2–4 weeks of logs summarized, and the safety rules in the system prompt.
- Tool calls the coach can make: `get_profile`, `get_recent_workouts`, `propose_plan`, `log_feedback`. Keep the user in control: show the proposed change before saving.
- Stream chat responses; cache plan generation; budget tokens (summarize logs, don't dump raw rows).

## Data sources (optional integrations)

- Strava API (OAuth, activities), Fitbit Web API, Google Health Connect (Android only, no web API), Apple HealthKit (iOS only — needs native app or export file import). For a hackathon web app: CSV/JSON import or Strava OAuth is the realistic path; mock the rest.
- Exercise library: build a small seed table (name, primary muscles, equipment, cues, video/gif URL) rather than relying on an external API at demo time.

## Suggested data model (Supabase/Postgres)

`profiles` (user_id, goal, level, days_per_week, equipment[], injuries, units) · `exercises` (id, name, muscles[], equipment, cues) · `programs` (id, user_id, week_start, plan_json) · `workouts` (id, user_id, program_id, date, notes) · `sets` (workout_id, exercise_id, set_no, reps, load, rpe) · `body_metrics` (user_id, date, weight, waist) · `coach_messages` (user_id, role, content, created_at). RLS: `user_id = auth.uid()` on every user table.

## Demo tips

Seed a demo user with 3 weeks of history so trends, PRs and adaptive changes are visible immediately. Have a fallback recorded video for the pose demo in case the venue camera/lighting fails.
