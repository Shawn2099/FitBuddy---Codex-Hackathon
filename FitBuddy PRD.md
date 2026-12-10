# FitBuddy PRD

Dec 10, 2026 · @Shawn

## Overview

FitBuddy is a pet-style AI fitness buddy that lives with you through the day. At your desk it slips in tiny workouts you can do in office clothes; at home it coaches harder sessions through the phone camera. It watches you move, coaches you by voice, logs your water and snacks with one tap, and grows stronger as you look after yourself. It is built for people too busy to work out: founders, students and desk workers.

- **Problem:** busy people sit 12+ hours a day, skip exercise, sleep late and forget water and food. Free AI already knows what exercise to do; what is missing is someone who fits it into your day and watches you actually do it.
- **Users:** founders, MTech and college students, desk workers in Kochi and beyond, including people with ADHD and dyslexia.
- **Pitch line:** "Everyone has a free AI that knows what exercise to do. Nobody has one that fits it into your workday and watches you actually do it."
- **Working name:** FitBuddy (placeholder).

## Two modes

| | Desk mode | Home mode |
| --- | --- | --- |
| Device | Laptop webcam, facing you | Phone on the floor, side-on |
| Where | Office desk, in work clothes | Home, a park, before a turf game |
| Length | 1 to 3 minute "desk snacks" | 2 to 10 minute workouts |
| Camera sees | Upper body, seated or standing by the desk | Full body |
| Exercises | Shoulder shrugs, overhead arm raises, neck side tilts, seated torso twists, side bends, chest opener, chair sit-to-stand; later desk push-ups, standing march, 20-20-20 eye break | Squats, push-ups; later plank, jumping jacks, lunges |
| Trigger | Sitting reminder, or tap the buddy | Tap a workout on Home |

Both modes share the buddy, XP, HP, streak, quick log, voice coach and daily summary. A switch on Home picks the mode.

## Personalised plans

Every session is picked for the user from their own data. Plain code rules choose the exercises, reps and length; the AI only writes the coach lines and a one-line reason ("Your neck's been stuck for 3 hours, let's loosen it").

- **Onboarding data:** job type, hours sitting a day, pain areas (neck, back, wrists, eyes), fitness level, goal, daily time.
- **Check-in:** one-tap energy before each session (sleepy, okay, pumped).
- **Tracked data:** time sitting since the last move, past reps and form score per exercise, skipped exercises, time of day, quick-log entries.
- **Example rules:** neck pain and 2+ hours sitting gives neck tilts, shrugs and a chest opener. Low energy gives a shorter, seated routine. Three clean sessions in a row raise the level (more reps or a harder variant). A skipped exercise is swapped for another one that works the same area. No water by 3 PM brings a water nudge; a snack log suggests a short walk or 10 squats.

## Quick log

Tap the wobble-head buddy and a bubble menu pops out around it. One tap logs one item.

- **Items:** water, chai, snack (Lays and the like), fruit, meal, walk.
- **Reaction:** the buddy answers kindly, never with guilt. Water: "Poli! Hydrated." Snack: "Enjoy! 10 squats later?" Water and fruit add a little HP.
- **Laptop:** the buddy floats in a small always-on-top window over your work (Chrome Document Picture-in-Picture); click it to log.
- **Phone:** the buddy button on every screen, plus a notification with quick buttons (Water, Snack) that logs without opening the app. A web app cannot pin a notification permanently, so it is re-sent every hour or two; a truly permanent one needs a native app (next step).
- The logs feed the personalised plans and the daily summary.

## Goals

The demo succeeds if a judge watches one desk snack and one home workout end to end without a glitch.

- Desk mode on the laptop: the sitting reminder fires, the buddy picks a 1-minute desk snack, the webcam counts shrugs and arm raises, and the coach reacts.
- Home mode on the S23 Ultra: the camera counts 10 squats correctly and the buddy levels up.
- Tapping the buddy logs a water and a snack in one click each, and the daily summary shows them.
- It runs as an installed app on the phone and on the laptop.
- The pitch hits the judging points: creativity, technical build, real impact, user experience and use of OpenAI.

## Features in priority order

Build strictly top to bottom. P0 must ship; P1 makes it impressive; P2 only if time is left.

| # | Priority | Feature | Done when |
| --- | --- | --- | --- |
| 1 | P0 | Camera pose tracking with visible joints | Skeleton overlays the body at about 30 fps on laptop and phone; joints glow green when good, red when wrong, and pulse on each rep |
| 2 | P0 | Desk exercises | Shrugs, overhead arm raises, neck tilts, torso twists and chair sit-to-stand counted from the laptop webcam, seated |
| 3 | P0 | Home exercises | Squats and push-ups: 10 real reps counted as 10, no double counts |
| 4 | P0 | Setup guides | Desk: "sit facing the laptop, upper body in view". Home: "phone on the floor, side-on, full body in view" |
| 5 | P0 | Form detection rules | Angle rules per exercise with a calibration rep, smoothing and confidence checks (see How form detection works) |
| 6 | P0 | Onboarding | Name, selfie, job, sitting hours, pain areas, goal and daily time in a few taps; no password |
| 7 | P0 | Personalised plan engine | Deterministic rules pick exercises, reps and length from onboarding, energy check, history and quick logs |
| 8 | P0 | Wobble-head mascot | Selfie head cropped on the device, placed on a fixed cartoon body, bounces on each rep |
| 9 | P0 | Quick log | Tap the buddy: water, chai, snack, fruit, meal, walk in one click each; buddy reacts kindly |
| 10 | P0 | Sitting reminder | After 50 minutes of sitting (timer), the buddy offers a 1-minute desk snack |
| 11 | P0 | Gentle cues, haptics and sound | Tip on screen, phone vibrates, chenda beat on every good rep |
| 12 | P0 | HP, XP, levels and celebration | Reps and good logs earn XP and HP; confetti and chenda melam on level-up |
| 13 | P0 | Session flow and summary | One tap starts a timed session; it ends with XP, reps and form score |
| 14 | P0 | Daily summary | Time sat, sitting breaks, reps, water, snacks and streak for today |
| 15 | P0 | Accessible, playful UI | Icons first, Lexend font, short lines, big rounded buttons, no guilt messages |
| 16 | P0 | Permission error screens | Clear help if the camera or mic is blocked |
| 17 | P1 | Floating desk buddy | Always-on-top mini window on the laptop (Document Picture-in-Picture); click to log or start a desk snack |
| 18 | P1 | AI voice coach (GPT-Live) | Speaks Manglish; one short text event per rep reaches the coach; it adjusts when you say "I'm tired" |
| 19 | P1 | Quick-log notification | Phone notification with Water and Snack buttons, re-sent every 1 to 2 hours |
| 20 | P1 | More exercises | Desk push-ups, standing march, 20-20-20 eye break; plank timer, jumping jacks, lunges at home |
| 21 | P1 | Webcam sitting detection | The reminder uses "still at the desk" from the webcam instead of a plain timer |
| 22 | P1 | Settings | Voice on or off; English, Manglish or Malayalam; sound, vibration, nudges, daily goal |
| 23 | P1 | Profile, streaks and weekly chart | Reps, minutes, water and form score across the week; badges |
| 24 | P1 | Installable app | PWA installs on phone and laptop; APK via PWABuilder |
| 25 | P2 | Cartoon head (gpt-image-2) | Opt-in: selfie turned into a cartoon head; photo sent only with permission |
| 26 | P2 | Office league | Team leaderboard of desk snacks per week |
| 27 | P2 | Map tab | Nearby gyms, parks and turfs from the phone's GPS |
| 28 | P2 | Sports drills | Sevens footwork, Kalari warm-up, pre-match warm-up |
| 29 | P2 | Vallam kali room raid | Everyone's reps row one shared boat, live on the projector |
| 30 | P2 | Replay review | Vision model explains your worst rep from a saved frame |
| 31 | P2 | Monsoon mode | Suggests indoor workouts when it is raining |
| 32 | P2 | Play-safe check | 3-question check before hard exercise, plus CPR video links |
| 33 | P2 | Health Connect steps | Steps and watch data via a Capacitor plugin (stretch only) |

Pitch framing: "a coach for every busy desk worker and student who can't afford one, from the office chair to the living room."

## UX and Kerala flavour

The app should feel like a playful language-learning app, with its own mascot and a Kerala voice.

- **Mascot:** your own wobble head on a fixed cartoon body. It reacts with moods and bounces on every rep. No copied brand characters or colours.
- **Habit loop:** 1-minute desk snacks and 2-minute home workouts, streak flame, XP, one-tap quick log, celebration screens, a daily summary.
- **Kind, not guilt:** missed days get "welcome back!", never a sad or angry buddy.
- **Manglish voice lines:** "Eda mone, 10 more!", "Poli! Adipoli!", "Kidu form!", "Chaya break later, squats now".
- **Sounds:** a chenda beat on each good rep, chenda melam on level-up.
- **Badges:** Spine Saver, Hydration Hero, Chaya Earned, Vallam Champion, Kalari Starter.
- **Privacy line for the pitch:** video and selfies stay on your device.

## Wobble-head mascot

Every user's buddy is their own wobble-head self, made from a selfie at sign-up.

1. **Sign-up:** the user takes one selfie.
2. **Crop:** MediaPipe face detection crops the head on the phone.
3. **Assemble:** the head sits on a fixed cartoon body.
4. **Animate:** a spring animation bounces the head on each rep, wobbles harder on level-up, and changes mood with HP.
5. **Optional cartoon head (P2):** gpt-image-2 turns the selfie into a cartoon head, only after the user agrees to send the photo.
6. **Optional mirror mode (P2):** the head follows the user's real head movement from pose tracking.

The selfie stays on the phone by default. Demo moment: snap a judge's selfie and show their wobble head doing squats.

## How form detection works

Rules on the phone find mistakes instantly; GPT-Live only talks about them. Video never goes to the AI.

1. MediaPipe gives 33 joints per frame.
2. Code computes joint angles, counts reps and checks form rules.
3. A mistake turns its joint red, vibrates the phone and shows a tip.
4. Once per rep, a short text event goes to GPT-Live, e.g. `rep 7 · knee 95° · back lean 40° (too much)`.
5. GPT-Live replies in Manglish: "Kidu! Chest up a bit, eda."

| Exercise | Mistake | Starting rule | Cue |
| --- | --- | --- | --- |
| Squat | Too shallow | Knee angle above 100° at the bottom | Go lower |
| Squat | Leaning forward | Torso more than 45° from vertical | Chest up |
| Squat | Knees caving in | Knees closer than ankles | Knees out |
| Push-up | Sagging hips | Shoulder-hip-ankle line below about 160° | Tight core |
| Push-up | Half reps | Elbow above 100° at the bottom | Go lower |
| Plank | Hips high or low | Shoulder-hip-ankle line outside 165° to 195° | Straight line |
| Jumping jack | Arms not overhead | Wrists below the head | Arms up |
| Shoulder shrug (desk) | Half shrug | Shoulder rise under about 30% of the shoulder-to-ear distance | Shrug higher |
| Overhead arm raise (desk) | Arms not up | Wrists below the top of the head | Reach up |
| Neck side tilt (desk) | Shoulder lifting instead | Shoulder rises while the ear moves down | Shoulders down |
| Torso twist (desk) | Too small | Shoulder width shrinks less than about 20% | Turn more |
| Chair sit-to-stand (desk) | Not standing up fully | Nose rises less than about 40% of torso length | Stand tall |

Desk exercises use the front-facing laptop webcam, so they rely on upper-body landmarks (nose, ears, shoulders, elbows, wrists) and ignore the legs.

These numbers are starting points; tune them on yourself in the first hour.

**Accuracy:** a 2026 MediaPipe mobile study reported about 85% for squats and 83% for push-ups, so expect some wrong calls. To reduce them:

- Fixed side-on camera view, with the setup guide.
- One calibration rep scales thresholds to the person's body.
- Smooth over a few frames; cue only after 2 or 3 bad frames in a row.
- Ignore joints with low confidence.
- Phrase cues as tips, never "wrong".

**Reference repos:** [LearnOpenCV AI Fitness Trainer](https://learnopencv.com/ai-fitness-trainer-using-mediapipe) for squat thresholds and camera views; [Swole Patrol](https://devpost.com/software/swole-patrol) for a JavaScript FormAnalyzer structure; [Exercise-Correction](https://github.com/NgoQuocBao1010/Exercise-Correction) (MIT) for trained form-error models; [rep-counter](https://cybertroniankelvin.github.io/rep-counter) for rep logic.

## OpenAI products used

Seven OpenAI products carry the app, from the build to the coach's voice. Pitch line: "Built with Codex, coached by GPT-Live, drawn by gpt-image."

| OpenAI product | Where it is used |
| --- | --- |
| Codex | Builds the whole app overnight |
| GPT-Live | Live voice coach: hears you and talks back in Manglish during workouts |
| Custom voice (from a text description) | The buddy's own voice, e.g. "a cheerful Kochi chettan" |
| GPT-Live-Transcribe | Understands mixed Malayalam and English speech |
| GPT text model | Workout summaries, weekly progress talk, next-workout plan |
| GPT vision (image input) | Replay review of your worst rep from a saved frame |
| gpt-image-2 | Opt-in cartoon wobble head from a selfie; badge and mascot art |

During a workout: MediaPipe counts reps and finds mistakes on the phone; each rep's result goes as text to GPT-Live; GPT-Live answers in the buddy's custom voice; your replies are understood by GPT-Live-Transcribe; afterwards the GPT text model writes the summary and next plan.

Next steps for the pitch, not built tonight: a ChatGPT app (Apps SDK) version, and an agent (Agents SDK) that plans weekly training.

**Buddy voice:** use a voice made from a text description, which is free to create, needs no recording, and works only with GPT-Live. Example description: "A cheerful, energetic young Malayali man with playful coach energy, fast but clear." Manglish comes from the session instructions. Cloning a real voice from a recording needs a consent recording and OpenAI sales approval, so "your buddy speaks in your own voice" is a next step for the pitch, not tonight. [Custom voices guide](https://developers.openai.com/api/docs/guides/custom-voices)

## Tech stack

One PWA in plain JavaScript, served from the laptop: desk mode runs in the laptop browser, home mode runs on the phone.

| Part | Choice |
| --- | --- |
| Frontend | HTML, JavaScript, Vite; screens from Google Stitch |
| Pose tracking | MediaPipe Pose Landmarker lite, GPU delegate, VIDEO mode, 1 pose |
| Rep logic | Angle thresholds with hysteresis; [rep-counter](https://cybertroniankelvin.github.io/rep-counter) as reference |
| Voice coach | OpenAI GPT-Live over WebRTC; key stays on the server |
| Text and vision | Current OpenAI GPT model for summaries and replay review |
| Backend | Node and Express on the laptop |
| Database | SQLite, one file |
| Floating desk buddy | Chrome Document Picture-in-Picture API (always-on-top mini window) |
| Notifications | Web Notifications with action buttons via the service worker |
| Plan engine | Plain JavaScript rules, unit-tested; no LLM in the decision |
| Map (P2) | Leaflet, OpenStreetMap, Overpass API (fitness\_centre, park, pitch) |
| Phone access | Same hotspot plus Chrome insecure-origin flag; Cloudflare quick tunnel at demo time |
| APK | PWABuilder (needs the https tunnel link) |
| Built with | Codex |

## Reuse kit

Start from these instead of writing from scratch. Codex prompt to begin: "Start from the MediaPipe Hugging Face demo and the OpenAI GPT-Live WebRTC example, then add…"

| Feature | Reuse | Note |
| --- | --- | --- |
| Voice coach | [OpenAI GPT-Live WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc) and [GPT-Live training](https://developers.openai.com/api/training/gpt-live/3-build-your-first-voice-application-with-gpt-live) | Node example needs Node.js 22.6+; browser must be on HTTPS or localhost |
| Camera and reps | [MediaPipe pose demo (Hugging Face)](https://huggingface.co/spaces/rootstrap-org/mediapipe-pose-demo/blob/main/index.html) | Single-file browser squat and curl counter; the base to start from |
| Rep logic | [rep-counter](https://cybertroniankelvin.github.io/rep-counter) | Zero-dependency JavaScript |
| Form rules | [LearnOpenCV AI Fitness Trainer](https://learnopencv.com/ai-fitness-trainer-using-mediapipe), [Swole Patrol](https://devpost.com/software/swole-patrol) | Thresholds and a JavaScript FormAnalyzer structure |
| Wobble-head cut-out | MediaPipe Selfie Segmentation | Clean head cut-out from the selfie; wobble is plain CSS |
| Map | [Overpass and Leaflet minimal example](https://gist.github.com/tyrasd/45e4a6a44c734497e82ccaae16a9c9ea), [leaflet-overpass-layer](https://www.npmjs.com/package/leaflet-overpass-layer) | Swap tags to fitness\_centre, park, pitch |
| Installable app | [vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa), PWABuilder | One config line; APK from the https link |
| Confetti | canvas-confetti | Level-up celebration |
| Sounds | Howler.js | Reliable chenda playback on phones |
| Font | Lexend (Google Fonts) | Download for offline use |

## Out of scope and risks

**Not building tonight:** native Android app, NPU acceleration, Google Fit (retired end of 2026), Google Health API, logins and passwords, medical advice of any kind.

| Risk | Fallback |
| --- | --- |
| Camera blocked on phone over plain http | Chrome insecure-origin flag, or the Cloudflare tunnel |
| Rep counting jittery live | Fixed side-on phone position guide; keep to squats for the demo |
| Malayalam voice sounds poor | English with Manglish phrases ("Eda, 10 more!") |
| Voice coach setup eats time | Browser text-to-speech cues; voice moves to P2 |
| Venue Wi-Fi drops | Phone hotspot; everything runs on the laptop |
| Live demo fails | Pre-recorded 60-second demo video |

## Build timeline

The event runs 7:30 PM to 7:30 AM; P0 is done by 1:00 AM, so the rest of the night is upside.

1. **7:30 to 8:30 PM** — Project setup, camera and skeleton working on laptop and phone; test Malayalam voice.
2. **8:30 to 10:30 PM** — Rep counters: desk (shrugs, arm raises, neck tilts) and home (squats, push-ups); form cues.
3. **10:30 PM to 1:00 AM** — Onboarding, plan engine, buddy, quick log, sitting reminder, HP, XP, session flow, daily summary. P0 complete.
4. **1:00 to 3:00 AM** — GPT-Live voice coach.
5. **3:00 to 4:30 AM** — Floating desk buddy, quick-log notification, profile and streaks, more exercises.
6. **4:30 to 5:30 AM** — PWA install, APK, any P2 feature that fits.
7. **5:30 to 7:30 AM** — Freeze code, record backup video, rehearse the pitch.

## Demo script

Three minutes, led by the personal story, with the live workout as the centrepiece.

1. **Story (30 s):** "I'm an MTech student running a startup. I sleep at 4 AM, sit 12 hours a day and haven't moved all week. Free AI knows what I should do; nobody fits it into my day."
2. **Desk snack (50 s):** the buddy floats over the code editor; the sitting reminder fires; it picks neck tilts and shrugs because my profile says neck pain; the webcam counts them seated and the coach reacts in Manglish.
3. **Quick log (15 s):** tap the buddy, log a water and a Lays; it answers kindly and suggests 10 squats later.
4. **Home workout (60 s):** prop up the phone, do 10 squats side-on; the counter and voice coach react, the buddy levels up. Say "I'm tired" and the coach adjusts.
5. **Close (25 s):** the daily summary (sat 6 h, 5 breaks, 80 reps, 4 waters); built overnight with Codex and GPT-Live; next steps are a native app with a permanent notification, Health Connect and an office league.

## Before the event

Finish these before 7:30 PM so the first hour goes to building.

- [ ] OpenAI API key works with GPT-Live; credits added
- [ ] Ask organisers whether pre-made assets and setup are allowed
- [ ] MediaPipe demo runs on the S23 Ultra; Chrome insecure-origin flag set
- [ ] Node, Codex and cloudflared installed on the laptop
- [ ] Stitch screens exported
- [ ] Mascot body art made with gpt-image-2
- [ ] Royalty-free chenda sound clips saved
- [ ] Lexend font downloaded for offline use
- [ ] Phone stand or tripod packed
- [ ] Chargers, power bank, extension cord, earphones, small speaker
- [ ] Enough mobile data for the hotspot
- [ ] Proper meal eaten; water bottle and snacks packed
