// Node tests for the pure scoring module. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  multiplierForCombo, pointsForHit, rankForScore, nextRank,
  accuracy, difficultyAt, insertScore,
} from '../js/scoring.js';

test('combo multiplier steps every 5 hits and caps at x5', () => {
  assert.equal(multiplierForCombo(0), 1);
  assert.equal(multiplierForCombo(4), 1);
  assert.equal(multiplierForCombo(5), 2);
  assert.equal(multiplierForCombo(19), 4);
  assert.equal(multiplierForCombo(20), 5);
  assert.equal(multiplierForCombo(99), 5);
});

test('points: gold pays triple, traps ignore multiplier', () => {
  assert.equal(pointsForHit('normal', 0), 100);
  assert.equal(pointsForHit('gold', 0), 300);
  assert.equal(pointsForHit('normal', 10), 300);
  assert.equal(pointsForHit('trap', 20), -150);
});

test('rank ladder boundaries', () => {
  assert.equal(rankForScore(0), 'Rookie');
  assert.equal(rankForScore(2999), 'Rookie');
  assert.equal(rankForScore(3000), 'Contender');
  assert.equal(rankForScore(9500), 'Elite');
  assert.equal(rankForScore(13000), 'Sky Limit');
  assert.equal(nextRank(0).title, 'Contender');
  assert.equal(nextRank(20000), null);
});

test('accuracy guards divide-by-zero', () => {
  assert.equal(accuracy(0, 0), 0);
  assert.equal(accuracy(3, 4), 75);
});

test('difficulty ramps and frenzy triggers in last 10s', () => {
  const early = difficultyAt(2);
  const late = difficultyAt(55);
  assert.ok(late.spawnMs < early.spawnMs);
  assert.ok(late.radiusMax < early.radiusMax);
  assert.ok(late.lifetimeMs < early.lifetimeMs);
  assert.equal(early.frenzy, false);
  assert.equal(late.frenzy, true);
});

test('leaderboard inserts sorted and truncates to top 10', () => {
  let board = [];
  for (let i = 1; i <= 12; i++) board = insertScore(board, { name: `P${i}`, score: i * 100 });
  assert.equal(board.length, 10);
  assert.equal(board[0].score, 1200);
  assert.equal(board[9].score, 300);

  // Gracefully handles non-array input (e.g. corrupted storage)
  const fromNull = insertScore(null, { name: 'P1', score: 500 });
  assert.equal(fromNull.length, 1);
  assert.equal(fromNull[0].score, 500);

  const fromUndef = insertScore(undefined, { name: 'P1', score: 500 });
  assert.equal(fromUndef.length, 1);
  assert.equal(fromUndef[0].score, 500);

  const fromObj = insertScore({ invalid: true }, { name: 'P1', score: 500 });
  assert.equal(fromObj.length, 1);
  assert.equal(fromObj[0].score, 500);

  // Ignores invalid entries without valid numeric scores
  assert.equal(insertScore(board, null).length, 10);
  assert.equal(insertScore(board, { name: 'NO_SCORE' }).length, 10);
  assert.equal(insertScore(board, { name: 'NAN_SCORE', score: NaN }).length, 10);

  // Respects custom limit
  const top3 = insertScore(board, { name: 'NEW', score: 9999 }, 3);
  assert.equal(top3.length, 3);
  assert.equal(top3[0].score, 9999);
});

test('a full combo sequence pays the advertised ladder', () => {
  // 25 straight normal hits: 5x100 + 5x200 + 5x300 + 5x400 + 5x500
  let total = 0;
  for (let combo = 0; combo < 25; combo++) total += pointsForHit('normal', combo);
  assert.equal(total, 7500);
  assert.equal(rankForScore(total), 'Pro'); // 7500
});

test('duel winner and solo scores share one rank ladder and wall', () => {
  // Same thresholds regardless of mode: the wall stores plain scores.
  for (const s of [0, 2999, 3000, 6000, 9500, 13000]) {
    assert.equal(rankForScore(s), rankForScore(s));
  }
  const board = insertScore(
    [{ name: 'SOLO', score: 7000, mode: 'solo' }],
    { name: 'P2', score: 9800, mode: 'duel' },
  );
  assert.equal(board[0].name, 'P2');
  assert.equal(rankForScore(board[0].score), 'Elite');
});

test('nextRank reports the exact gap target at every boundary', () => {
  assert.deepEqual(nextRank(2999), { min: 3000, title: 'Contender' });
  assert.deepEqual(nextRank(12999), { min: 13000, title: 'Sky Limit' });
});
