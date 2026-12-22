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
  assert.equal(rankForScore(2499), 'Rookie');
  assert.equal(rankForScore(2500), 'Contender');
  assert.equal(rankForScore(8000), 'Elite');
  assert.equal(rankForScore(11000), 'Sky Limit');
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
});
