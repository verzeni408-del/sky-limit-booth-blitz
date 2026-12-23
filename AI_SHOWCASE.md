# AI Workflow Showcase — SKY LIMIT: Duel Dash

*How a one-person team with a phone, an AI agent, and JetBrains tooling built a booth-ready mini-game for the Cloud9 x JetBrains "Sky's The Limit" Hackathon.*

## The setup

- **Human:** Varaz (Indonesia) — product direction, concept approval, final go/no-go on every submission. Works phone-only; no laptop.
- **AI agent (Udin):** research, game design, implementation, testing, screenshots, repo and demo deployment.
- **JetBrains:** Junie CLI 26.9.7 installed and verified (`junie --version`) for this project, with project guidelines in `.junie/AGENTS.md`. The hackathon All Products Pack + AI Ultimate codes arrived by email on 23 Dec 2026.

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
- The edge-case review list Junie will run (resize mid-duel, pointer capture,
  leaderboard storage failure) was meanwhile checked by hand and fixed in code:
  targets clamp inside their half on resize/drift, pointer capture is set per
  pointer for multi-touch, and leaderboard saves are try/catch with a
  BroadcastChannel + storage-event sync for the second screen.
- Unit tests grew from 6 to 9, asserting the full combo payout ladder, the
  shared Solo/Duel rank ladder, and exact next-rank boundaries.

- Later on 23 Dec 2026 the hackathon codes (All Products Pack + AI Ultimate)
  were redeemed to the JetBrains account and a real Junie CLI session ran
  headlessly against this repo: review the game, run the Node tests, fix up
  to three small safe issues without touching gameplay, scoring, or visuals.
  Junie accepted changes, all verified by re-running the suite (9/9 pass):
  leaderboard loading/insertion now guards against corrupted non-array
  storage, the frame delta is clamped at zero, the game auto-pauses when
  the tab is hidden mid-round, and a rejected AudioContext resume no longer
  surfaces as an unhandled promise rejection. Junie also extended the
  leaderboard test to cover the corrupted-storage case. No gameplay,
  balance, or visual change was made, and nothing was committed by Junie
  itself — the human/agent reviewed the diff before it landed.

## Lessons so far

- **Constraints are the design.** "Booth, one minute, queue of fans" produced a sharper game than "make something fun" ever would.
- **AI speed needs human gates.** The agent builds and verifies; the human approves concepts and submissions. Screenshots before submit, every time.
- **Lightweight tooling wins on weak hardware.** Junie CLI runs happily in a terminal on a small VM where a full IDE would not — the right JetBrains tool for the machine we actually have.
