# AI Workflow Showcase — SKY LIMIT: Duel Dash

*How a one-person team with a phone, an AI agent, and JetBrains tooling built a booth-ready mini-game for the Cloud9 x JetBrains "Sky's The Limit" Hackathon.*

## The setup

- **Human:** Varaz (Indonesia) — product direction, concept approval, final go/no-go on every submission. Works phone-only; no laptop.
- **AI agent (Udin):** research, game design, implementation, testing, screenshots, repo and demo deployment.
- **JetBrains:** Junie CLI 26.9.7 installed for this project, with project guidelines in `.junie/AGENTS.md`. The hackathon's All Products Pack + AI Ultimate codes are being redeemed to the team JetBrains account so Junie runs on the AI Ultimate plan.

## What the workflow actually looked like

1. **Dissect before building.** We read the official rules first: category fit (Event Mini Game), judging criteria, evidence requirements for JetBrains tool use, and the submission checklist. The concept — a 60-second aim arena with a same-screen duel — was chosen specifically against the *Potential Impact* criterion: booths need one-minute rounds, instant comprehension, and a reason to queue again (leaderboard + rank ladder).
2. **Original IP, zero assets.** No third-party names, logos, or artwork. Every visual is drawn in Canvas code; every sound is procedural WebAudio. That keeps the demo link instant-load and the licensing clean.
3. **Pure logic, tested.** Scoring, combo multipliers, rank thresholds, and the difficulty ramp live in a dependency-free module (`js/scoring.js`) with Node unit tests (6 passing). The browser game and the tests import the exact same code.
4. **Screenshot-verified.** Menu, solo, and duel states are captured headlessly (`assets/shot-*.png`) and eyeballed before anything is submitted. This caught a real bug: an orb drawn after its lifetime expired produced a negative gradient radius and froze the render loop. Fixed by clamping age/radius — the kind of bug that only shows up when you actually look at the game.
5. **Honest demo mode.** `?demo=duel` / `?demo=solo` / `?demo=attract` / `?demo=board` freeze the clock and seed the HUD for booth attract screens and screenshots. Normal play never sets that flag.
6. **Competitor scan, then pivot.** Before submitting we surveyed the published Category 3 entries and found two problems: our working title collided with an earlier entry, and solo aim-trainers were the most crowded genre in the field. The fix was a rename (Booth Blitz → Duel Dash) and promoting our rarest feature — the same-screen 2P duel — to the headline, plus the standard booth package rivals had (attract screen, second-screen scoreboard, score card, idle auto-reset).

## Where Junie fits

Junie CLI is the JetBrains tool on this project. The plan for the pre-submission pass, once AI Ultimate activation lands on the account:

- **Review pass:** Junie reviews `js/main.js` for edge cases (resize mid-duel, pointer capture, leaderboard storage failures) against the guidelines in `.junie/AGENTS.md`.
- **Refactor pass:** extract target spawning/FX helpers if Junie finds duplication worth removing — only changes that keep tests green get merged.
- **Test pass:** Junie proposes additional unit tests for difficulty/rank boundaries; we keep the ones that assert real behaviour.

This file will be updated with the concrete Junie session outcomes (tasks run, changes accepted/rejected, and why) before the submission deadline — the story is only worth telling if it's true.

## Lessons so far

- **Constraints are the design.** "Booth, one minute, queue of fans" produced a sharper game than "make something fun" ever would.
- **AI speed needs human gates.** The agent builds and verifies; the human approves concepts and submissions. Screenshots before submit, every time.
- **Lightweight tooling wins on weak hardware.** Junie CLI runs happily in a terminal on a small VM where a full IDE would not — the right JetBrains tool for the machine we actually have.
