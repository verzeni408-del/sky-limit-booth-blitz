# SKY LIMIT: Booth Blitz

**A 60-second aim & reflex arena built for esports booths.**
One link, instant load, no installs — tap the orbs, chain the combo, dodge the traps, and get your name on the booth wall.

![Menu](assets/shot-menu.png)

## Why a booth game?

A venue booth has three hard constraints: a queue of fans, a screen everyone can see, and about a minute of attention per person. Booth Blitz is designed around exactly that:

- **Understandable in 3 seconds** from two metres away — big glowing orbs, one verb: tap.
- **60-second rounds** keep the queue moving, while the persistent leaderboard and rank ladder (Rookie → Sky Limit) pull people back for "one more run".
- **Same-screen 2P duel** turns a single booth screen into a crowd magnet: split arena, independent targets/combos, multi-touch supported, winner banner at time-up.
- **Zero friction**: pure HTML/CSS/JS, no assets, no build step, procedural audio. It runs on a venue PC, a tablet, or a fan's phone from the same link.

## How to play

| Target | Effect |
| --- | --- |
| 🔵 Orb | +100, combo +1 |
| ⭐ Gold orb | +300, smaller and fades faster |
| 🔴 Trap | −150, combo reset, screen shake |

- Combo multiplier grows every 5 hits, up to **×5**. Missing, tapping a trap, or letting an orb fade breaks the streak — accuracy is a skill, not a suggestion.
- Difficulty ramps across the minute: faster spawns, smaller orbs, shorter lifetimes, more traps.
- The last 10 seconds are **Frenzy**: spawn rate spikes for a photo-finish ending.
- Solo results show accuracy, max combo, and your rank, then save to the top-10 booth leaderboard (local storage) with a daily-best tracker.

![Solo run](assets/shot-solo.png)
![2P duel](assets/shot-duel.png)

## Controls

- **Mouse / touch** — tap orbs (multi-touch works in duel)
- **Enter** — solo run · **D** — duel · **P / Esc** — pause · **M** — mute · **R** — rematch

Demo/attract mode for booth screens and screenshots: `?demo=solo` or `?demo=duel` (clock frozen, orbs linger).

## Tech

- Vanilla ES modules + Canvas 2D, DPR-aware rendering, `requestAnimationFrame` game loop.
- `js/scoring.js` — pure, dependency-free scoring/difficulty/rank logic, unit-tested in Node (`node --test tests/scoring.test.mjs`, 6 tests).
- `js/audio.js` — procedural WebAudio SFX (hit pitch climbs with your combo), zero audio files.
- `js/main.js` — game state, spawning, particles, HUD, duel regions, leaderboard persistence.
- All artwork is drawn in code. Original IP throughout — no third-party names, logos, or assets.

## JetBrains tooling

Built for the **Cloud9 x JetBrains "Sky's The Limit" Hackathon** (Event Mini Game category).

- **Junie CLI 26.9.7** (JetBrains' terminal coding agent) is installed and used on this project; project guidelines for Junie live in [`.junie/AGENTS.md`](.junie/AGENTS.md).
- The All Products Pack + AI Ultimate activation from the hackathon is being redeemed to the team JetBrains account so Junie runs on the AI Ultimate plan for review/refactor passes before submission.
- Full workflow story: [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
node --test tests/scoring.test.mjs
```

## License

MIT — see [LICENSE](LICENSE).
