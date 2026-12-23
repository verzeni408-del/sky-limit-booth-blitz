// Pure scoring helpers for SKY LIMIT: Duel Dash.
// Kept dependency-free so the same module runs in the browser and in Node tests.

export const TARGET_POINTS = {
  normal: 100,
  gold: 300,
  trap: -150,
};

/** Combo multiplier: every 5-hit streak step adds +1x, capped at x5. */
export function multiplierForCombo(combo) {
  if (combo <= 0) return 1;
  return Math.min(5, 1 + Math.floor(combo / 5));
}

/** Points for one hit, given the combo BEFORE this hit lands. */
export function pointsForHit(type, comboBefore) {
  const base = TARGET_POINTS[type] ?? 0;
  if (base <= 0) return base; // traps never benefit from a multiplier
  return base * multiplierForCombo(comboBefore);
}

/** Booth rank titles, tuned so a first-timer lands Rookie/Contender and
 *  only a genuinely fast, accurate run reaches Sky Limit. */
export const RANKS = [
  { min: 0, title: 'Rookie' },
  { min: 3000, title: 'Contender' },
  { min: 6000, title: 'Pro' },
  { min: 9500, title: 'Elite' },
  { min: 13000, title: 'Sky Limit' },
];

export function rankForScore(score) {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (score >= rank.min) current = rank;
  }
  return current.title;
}

export function nextRank(score) {
  for (const rank of RANKS) {
    if (score < rank.min) return rank;
  }
  return null;
}

export function accuracy(hits, shots) {
  if (shots <= 0) return 0;
  return Math.round((hits / shots) * 100);
}

/** Difficulty ramp across a 60s round. t = seconds elapsed.
 *  Returns spawn interval (ms), max live targets, target radius range and
 *  target lifetime (ms). The last 10 seconds are the booth "frenzy". */
export function difficultyAt(t, duration = 60) {
  const p = Math.min(1, Math.max(0, t / duration));
  const frenzy = t >= duration - 10;
  return {
    spawnMs: Math.round(820 - 430 * p) - (frenzy ? 110 : 0),
    maxTargets: frenzy ? 7 : 4 + Math.floor(p * 2),
    radiusMin: Math.round(30 - 9 * p),
    radiusMax: Math.round(46 - 12 * p),
    lifetimeMs: Math.round(1750 - 650 * p),
    goldChance: 0.12,
    trapChance: 0.10 + 0.06 * p,
    frenzy,
  };
}

/** Insert a score into a leaderboard array (desc), keep top `limit`. */
export function insertScore(board, entry, limit = 10) {
  const list = Array.isArray(board) ? board : [];
  if (!entry || typeof entry.score !== 'number' || Number.isNaN(entry.score)) {
    return list.slice(0, limit);
  }
  const next = [...list, entry].sort((a, b) => b.score - a.score);
  return next.slice(0, limit);
}
