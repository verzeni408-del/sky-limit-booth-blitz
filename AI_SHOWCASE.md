# AI Workflow Showcase — SKY LIMIT: Duel Dash

*How a one-person team with a phone, an AI agent, and JetBrains tooling built a booth-ready mini-game for the Cloud9 x JetBrains "Sky's The Limit" Hackathon.*

## The setup

- **Human:** Varaz (Indonesia) — product direction, concept approval, final go/no-go on every submission. Works phone-only; no laptop.
- **AI agent (Udin):** research, game design, implementation, testing, screenshots, repo and demo deployment.
- **JetBrains:** Junie CLI 26.9.7 installed and verified (`junie --version`) for this project, with project guidelines in `.junie/AGENTS.md`. The hackathon All Products Pack + AI Ultimate codes arrived by email on 23 Dec 2026 and were redeemed to the team JetBrains account the same day; Junie then ran a real review/fix/test session on this repo (details below).

## What the workflow actually looked like

1. **Dissect before building.** We read the official rules first: category fit (Event Mini Game), judging criteria, evidence requirements for JetBrains tool use, and the submission checklist. The concept — a 60-second aim arena with a same-screen duel — was chosen specifically against the *Potential Impact* criterion: booths need one-minute rounds, instant comprehension, and a reason to queue again (leaderboard + rank ladder).
2. **Original IP, zero assets.** No third-party names, logos, or artwork. Every visual is drawn in Canvas code; every sound is procedural WebAudio. That keeps the demo link instant-load and the licensing clean.
3. **Pure logic, tested.** Scoring, combo multipliers, rank thresholds, and the difficulty ramp live in a dependency-free module (`js/scoring.js`) with Node unit tests (9 passing). The browser game and the tests import the exact same code.
4. **Screenshot-verified.** Menu, solo, and duel states are captured headlessly (`assets/shot-*.png`) and eyeballed before anything is submitted. This caught a real bug: an orb drawn after its lifetime expired produced a negative gradient radius and froze the render loop. Fixed by clamping age/radius — the kind of bug that only shows up when you actually look at the game.
5. **Honest demo mode.** `?demo=duel` / `?demo=solo` / `?demo=attract` / `?demo=board` freeze the clock and seed the HUD for booth attract screens and screenshots. Normal play never sets that flag.
6. **Competitor scan, then pivot.** Before submitting we surveyed the published Category 3 entries and found two problems: our working title collided with an earlier entry, and solo aim-trainers were the most crowded genre in the field. The fix was a rename (Booth Blitz → Duel Dash) and promoting our rarest feature — the same-screen 2P duel — to the headline, plus the standard booth package rivals had (attract screen, second-screen scoreboard, score card, idle auto-reset).

## Where Junie fits — what has actually happened

- Junie CLI 26.9.7 is installed on the build VM and its version/help output verified.
- `.junie/AGENTS.md` in this repo carries the project guidelines Junie reads.
- On 23 Dec 2026 we ran Junie non-interactively; it correctly refused with
  "Cannot find authorization" because the JetBrains account activation from the
  hackathon codes had not been completed yet. We did not fake a session.
- The same edge-case list was meanwhile checked by hand and fixed in code
  before the Junie session below:
  targets clamp inside their half on resize/drift, pointer capture is set per
  pointer for multi-touch, and leaderboard saves are try/catch with a
  BroadcastChannel + storage-event sync for the second screen.
- Unit tests grew from 6 to 9, asserting the full combo payout ladder, the
  shared Solo/Duel rank ladder, and exact next-rank boundaries.

- Later on 23 Dec 2026 the hackathon codes (All Products Pack + AI Ultimate)
  were redeemed to the JetBrains account. Getting Junie to actually run here
  took real debugging: after auth succeeded it still died with "Connection
  failed". Root cause: Junie is a Java binary that ignores
  `http_proxy`/`https_proxy` environment variables, and this VM blocks direct
  egress — its LLM connection died while plain Python through the VM proxy
  worked. Fix: pass the proxy as Java system properties
  (`-Dhttps.proxyHost` etc.) to the Junie process. After that Junie
  authenticated and completed tasks normally.
- **The session:** one bounded task — edge-case review of `js/main.js` in
  three areas (resize mid-duel, pointer capture/multi-touch, leaderboard
  storage failure), fix only real bugs, no balance/visual changes, add
  behaviour tests, run the suite. Session screenshot:
  `assets/junie-session.png`.
- **Accepted changes (verified by diff + re-running the suite, 9/9 pass):**
  1. *Resize mid-duel* (`layoutRegions`): active orb positions scale
     proportionally from the old player region to the new one before clamping,
     instead of only clamping — orbs no longer jump when the booth screen is
     resized mid-round.
  2. *Leaderboard/daily storage:* in-memory fallbacks (`memBoard`/`memDaily`)
     when `localStorage` throws or is disabled, corrupted entries sanitised on
     load and render, daily best synced to the second screen via
     BroadcastChannel, `insertScore` guarded against non-array boards and
     invalid/NaN entries.
  3. *Small hardening Junie added on its own:* rejected
     `AudioContext.resume()` caught, frame delta clamped at zero, auto-pause
     when the tab is hidden mid-round.
  4. *Tests:* new `insertScore` assertions for null/undefined/corrupted
     boards, invalid entries, and custom limits.
- **Rejected / not changed:** pointer capture and multi-touch were reviewed
  and reported already correct (stateless `pointerdown` hit-testing, safe
  `setPointerCapture`, no dangling state on pointer cancel) — Junie changed
  nothing there and we accepted that verdict instead of forcing a diff. No
  gameplay, balance, scoring, or visual change was made, and nothing was
  committed by Junie itself — the diff was reviewed before it landed.

## Lessons so far

- **Constraints are the design.** "Booth, one minute, queue of fans" produced a sharper game than "make something fun" ever would.
- **AI speed needs human gates.** The agent builds and verifies; the human approves concepts and submissions. Screenshots before submit, every time.
- **Lightweight tooling wins on weak hardware.** Junie CLI runs happily in a terminal on a small VM where a full IDE would not — the right JetBrains tool for the machine we actually have.
