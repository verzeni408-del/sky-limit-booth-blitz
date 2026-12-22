# SKY LIMIT: Duel Dash

**Two fans. One screen. Sixty seconds.**
SKY LIMIT: Duel Dash is a same-screen 2-player aim duel built for esports booths: split arena, multi-touch, loser steps aside, winner stays on. A solo leaderboard mode warms up the queue, and a booth package (attract screen, second-screen scoreboard, score cards) runs the wall. One link, instant load, no installs.

![Menu — duel first](assets/shot-menu.png)

▶ **Demo video (24s, real gameplay):** [assets/demo-duel-dash.mp4](assets/demo-duel-dash.mp4)

## Why a booth game?

A venue booth has three hard constraints: a queue of fans, a screen everyone can see, and about a minute of attention per person. Duel Dash is designed around exactly that:

- **The duel is the headline.** Two fans share one screen in a split arena with independent targets, combos, and scores. Multi-touch means both play at once; the loser steps aside and the winner stays on, so the queue itself becomes the tournament.
- **Understandable in 3 seconds** from two metres away — big glowing orbs, one verb: tap.
- **60-second rounds** keep the queue moving, while the persistent leaderboard and rank ladder (Rookie → Sky Limit) pull people back for "one more run".
- **Booth package included**: idle attract screen with tap-to-duel, second-screen scoreboard (`?board=1`, live-updates from the game screen), downloadable PNG score card, and auto-reset to attract after 30 idle seconds.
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

![2P duel — the headline mode](assets/shot-duel.png)
![Attract screen](assets/shot-attract.png)
![Second-screen scoreboard](assets/shot-board.png)
![Solo run](assets/shot-solo.png)
![Duel result — winner stays](assets/shot-results.png)

## Controls

- **Mouse / touch** — tap orbs (multi-touch works in duel)
- **D** — duel · **Enter** — solo run · **P / Esc** — pause · **M** — mute · **R** — rematch

Booth URLs: `?board=1` second-screen scoreboard (live-updates when a score is saved on the game screen). Demo/screenshot hooks: `?demo=duel`, `?demo=solo`, `?demo=attract`, `?demo=board` (clock frozen, HUD seeded; normal play never sets these).

## Tech

- Vanilla ES modules + Canvas 2D, DPR-aware rendering, `requestAnimationFrame` game loop.
- `js/scoring.js` — pure, dependency-free scoring/difficulty/rank logic, unit-tested in Node (`node --test tests/scoring.test.mjs`, 6 tests).
- `js/audio.js` — procedural WebAudio SFX (hit pitch climbs with your combo), zero audio files.
- `js/main.js` — game state, spawning, particles, HUD, duel regions, leaderboard persistence.
- All artwork is drawn in code. Original IP throughout — no third-party names, logos, or assets.

## JetBrains tooling

Built for the **Cloud9 x JetBrains "Sky's The Limit" Hackathon** (Event Mini Game category).

- **Junie CLI 26.9.7** (JetBrains' terminal coding agent) is installed and used on this project; project guidelines for Junie live in [`.junie/AGENTS.md`](.junie/AGENTS.md).
- Hackathon All Products Pack + AI Ultimate codes arrived 23 Dec 2026; account activation is the remaining browser step before a live Junie review session. Junie CLI itself is installed and version-verified, and it refused to run unauthenticated — see [AI_SHOWCASE.md](AI_SHOWCASE.md) for exactly what has and has not happened.
- Full workflow story: [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
node --test tests/scoring.test.mjs
```

## License

MIT — see [LICENSE](LICENSE).
