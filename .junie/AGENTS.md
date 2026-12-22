# Project guidelines for Junie

SKY LIMIT: Booth Blitz — a 60-second aim/reflex mini-game for esports booths,
built for the Cloud9 x JetBrains "Sky's The Limit" Hackathon (Event Mini Game).

## Stack and constraints

- Vanilla HTML/CSS/JS ES modules. No build step, no frameworks, no external
  assets or fonts — the demo must instant-load from one link on weak hardware.
- Canvas 2D rendering in `js/main.js`; pure scoring/difficulty/rank logic in
  `js/scoring.js`; procedural WebAudio in `js/audio.js`.
- Original IP only. Never add third-party names, logos, artwork, or audio.

## Rules for changes

- Keep `js/scoring.js` dependency-free and pure; it is imported by both the
  browser game and the Node tests.
- Run `node --test tests/scoring.test.mjs` after any logic change; all tests
  must pass before a change is accepted.
- Booth-first UX: huge touch targets, readable HUD from two metres, rounds
  stay 60 seconds, duel stays same-screen split with multi-touch.
- Do not break the `?demo=solo` / `?demo=duel` attract mode (frozen clock,
  seeded HUD) used for booth screens and screenshots.
- Prefer small, reviewable diffs with a one-line rationale per change.

## Review focus

- Edge cases: window resize mid-round, pointer events at the duel divider,
  localStorage unavailable/full, tab visibility changes, audio context state.
- Performance: no per-frame allocations in the hot loop where avoidable,
  DPR capped at 2.
