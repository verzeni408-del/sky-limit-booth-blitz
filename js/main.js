// SKY LIMIT: Duel Dash — two fans, one screen, sixty seconds.
//
// Design goals (booth reality):
//  - The headline is the same-screen 2P duel: split arena, multi-touch,
//    loser steps aside, winner stays on. One booth screen, two players,
//    and a crowd that can read the score from two metres away.
//  - Solo is the warm-up / quiet-queue mode that feeds the leaderboard wall.
//  - Booth package: idle attract screen, second-screen scoreboard (?board=1),
//    downloadable score card, auto-reset back to attract when nobody plays.
//  - Zero assets, zero build step: one link, instant load, any phone or venue PC.
//
// Original IP throughout. No third-party names, logos, or artwork.

import {
  difficultyAt, pointsForHit, multiplierForCombo,
  rankForScore, nextRank, accuracy, insertScore,
} from './scoring.js';
import {
  sfxHit, sfxGold, sfxTrap, sfxMiss, sfxCount, sfxFanfare, sfxClick,
  setMuted, isMuted,
} from './audio.js';

const ROUND_SECONDS = 60;
const BOARD_KEY = 'skylimit.board.v1';
const DAILY_KEY = 'skylimit.daily.v1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layoutRegions();
}
window.addEventListener('resize', resize);

/* ------------------------------------------------------------------ state */
const game = {
  state: 'menu', // menu | attract | board | countdown | playing | paused | results
  mode: 'solo',  // solo | duel
  timeLeft: ROUND_SECONDS,
  elapsed: 0,
  countdownT: 0,
  lastCount: 4,
  shake: 0,
  players: [],
  saved: false,
  demo: false,
  boardOnly: false,   // ?board=1 second-screen scoreboard
  lastInput: performance.now(),
  lastResult: null,   // snapshot for the score-card download
};

function makePlayer(index, label, hue) {
  return {
    index, label, hue,
    orb: index === 1 ? ['#fdf4ff', '#e879f9', '#a21caf'] : ['#ffffff', '#22d3ee', '#0e7490'],
    accent: index === 1 ? '#f0abfc' : '#67e8f9',
    region: { x: 0, y: 0, w: W, h: H },
    score: 0, combo: 0, maxCombo: 0, hits: 0, shots: 0,
    targets: [], popups: [], particles: [], rings: [],
    spawnTimer: 0, flash: 0, flashColor: '239,68,68',
  };
}

function clampTargets() {
  for (const p of game.players) for (const t of p.targets) {
    t.x = Math.min(p.region.x + p.region.w - t.r, Math.max(p.region.x + t.r, t.x));
    t.y = Math.min(H - t.r, Math.max(118 + t.r, t.y));
  }
}
function layoutRegions() {
  for (const p of game.players) {
    const oldReg = p.region ? { ...p.region } : null;
    if (game.mode === 'duel' && game.players.length === 2) {
      p.region = { x: p.index === 0 ? 0 : W / 2, y: 0, w: W / 2, h: H };
    } else {
      p.region = { x: 0, y: 0, w: W, h: H };
    }
    if (oldReg && oldReg.w > 0 && oldReg.h > 0) {
      for (const t of p.targets) {
        const rx = (t.x - oldReg.x) / oldReg.w;
        const ry = t.y / oldReg.h;
        t.x = p.region.x + rx * p.region.w;
        t.y = ry * p.region.h;
      }
    }
  }
  clampTargets();
}

/* ------------------------------------------------------------- leaderboard */
let memBoard = null;
let memDaily = null;

function loadBoard() {
  try {
    const raw = localStorage.getItem(BOARD_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memBoard = parsed.filter((e) => e && typeof e.score === 'number' && typeof e.name === 'string');
        return memBoard;
      }
    }
  } catch { /* private mode / corrupted storage */ }
  return memBoard || [];
}
const boardChannel = ('BroadcastChannel' in window) ? new BroadcastChannel('skylimit.board') : null;
function saveBoard(board) {
  memBoard = board;
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(board)); } catch { /* private mode / quota */ }
  try { boardChannel?.postMessage('board'); } catch { /* ignore */ }
}
function todayKey() { return new Date().toISOString().slice(0, 10); }
function loadDaily() {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (raw !== null) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object' && d.day === todayKey() && typeof d.best === 'number') {
        memDaily = d;
        return memDaily;
      }
    }
  } catch { /* ignore */ }
  if (memDaily && memDaily.day === todayKey() && typeof memDaily.best === 'number') return memDaily;
  return { day: todayKey(), best: 0 };
}
function saveDaily(daily) {
  memDaily = daily;
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(daily)); } catch { /* ignore */ }
  try { boardChannel?.postMessage('daily'); } catch { /* ignore */ }
}

function fillBoardList(listEl, entries) {
  listEl.innerHTML = '';
  entries.forEach((e) => {
    if (!e || typeof e.score !== 'number') return;
    const li = document.createElement('li');
    const name = document.createElement('span'); name.className = 'name'; name.textContent = e.name || 'PLAYER';
    const pts = document.createElement('span'); pts.className = 'pts'; pts.textContent = e.score.toLocaleString();
    li.append(name, pts);
    listEl.appendChild(li);
  });
}

function renderBoard() {
  const board = loadBoard();
  fillBoardList($('board-list'), board);
  $('board-empty').style.display = board.length ? 'none' : 'block';
  fillBoardList($('attract-list'), board.slice(0, 5));
  $('attract-empty').style.display = board.length ? 'none' : 'block';
  fillBoardList($('big-board-list'), board);
  $('big-board-empty').style.display = board.length ? 'none' : 'block';
  const daily = loadDaily();
  const dailyText = daily.best > 0
    ? `Best score today: ${daily.best.toLocaleString()}`
    : 'Daily best resets at midnight — today\'s wall is open.';
  $('daily-best').textContent = dailyText;
  $('big-daily-best').textContent = dailyText;
}

/* ----------------------------------------------------------------- flow */
function show(id) {
  for (const s of ['menu', 'attract', 'board', 'countdown', 'paused', 'results']) {
    $(s).classList.toggle('hidden', s !== id);
  }
  $('btn-pause').classList.toggle('hidden', !(game.state === 'playing' || game.state === 'paused'));
}

const ATTRACT_AFTER_MS = 30000; // idle menu/results -> attract screen
function poke() { game.lastInput = performance.now(); }
function toAttract() {
  game.state = 'attract';
  game.players = [];
  renderBoard();
  show('attract');
}
function toBoard() {
  game.state = 'board';
  game.players = [];
  renderBoard();
  show('board');
}

function startGame(mode, { skipCountdown = false, startElapsed = 0 } = {}) {
  poke();
  game.mode = mode;
  game.players = mode === 'duel'
    ? [makePlayer(0, 'P1', 187), makePlayer(1, 'P2', 300)]
    : [makePlayer(0, 'SOLO', 199)];
  layoutRegions();
  game.elapsed = startElapsed;
  game.timeLeft = ROUND_SECONDS - startElapsed;
  game.saved = false;
  if (skipCountdown) {
    game.state = 'playing';
    show(null);
    // Pre-seed targets so screenshots/demos open mid-action.
    if (mode === 'duel') { for (let i = 0; i < 4; i++) spawnMirrored(); }
    else for (let i = 0; i < 4; i++) spawnTarget(game.players[0], true);
  } else {
    game.state = 'countdown';
    game.countdownT = 3.2;
    game.lastCount = 4;
    show('countdown');
  }
}

function endGame() {
  game.state = 'results';
  game.resultsAt = performance.now();
  for (const p of game.players) p.targets = []; // no orbs spawning/showing behind panel
  for (const id of ['btn-again', 'btn-menu']) $(id).disabled = true;
  setTimeout(() => { for (const id of ['btn-again', 'btn-menu']) $(id).disabled = false; }, 1000);
  poke();
  sfxFanfare();
  const [a, b] = game.players;
  const stats = $('result-stats');
  stats.innerHTML = '';
  const addStat = (value, label, cls = '') => {
    const d = document.createElement('div');
    d.className = `stat ${cls}`;
    d.innerHTML = `<b></b><span></span>`;
    d.querySelector('b').textContent = value;
    d.querySelector('span').textContent = label;
    stats.appendChild(d);
  };

  if (game.mode === 'duel') {
    $('result-kicker').textContent = 'DUEL RESULT · WINNER STAYS — NEXT CHALLENGER';
    let tieNote = '';
    let duelWinner = a.score === b.score ? null : (a.score > b.score ? a : b);
    if (!duelWinner) { // tie-break: accuracy, then best combo, then hits
      const key = (p) => [accuracy(p.hits, p.shots), p.maxCombo, p.hits];
      const ka = key(a), kb = key(b);
      for (let i = 0; i < 3 && !duelWinner; i++) {
        if (ka[i] !== kb[i]) {
          duelWinner = ka[i] > kb[i] ? a : b;
          tieNote = ` Tie-break: ${['accuracy', 'best combo', 'orbs hit'][i]}.`;
        }
      }
    }
    game.duelWinner = duelWinner;
    $('result-title').textContent = duelWinner ? `${duelWinner.label} WINS!` : 'DEAD HEAT!';
    $('result-score').textContent = `${a.score.toLocaleString()} : ${b.score.toLocaleString()}`;
    addStat(`${accuracy(a.hits, a.shots)}%`, 'P1 ACCURACY', 'p1');
    addStat(`×${multiplierForCombo(a.maxCombo)}`, 'P1 BEST COMBO', 'p1');
    addStat(`${accuracy(b.hits, b.shots)}%`, 'P2 ACCURACY', 'p2');
    addStat(`×${multiplierForCombo(b.maxCombo)}`, 'P2 BEST COMBO', 'p2');
    const winner = game.duelWinner;
    if (winner) {
      $('save-row').style.display = 'flex';
      $('btn-save').disabled = false;
      $('player-name').placeholder = `${winner.label} WINNER NAME`;
      $('save-note').textContent = `Winner stays on — next challenger steps up.${tieNote} ${winner.label} also takes the wall: ${winner.score.toLocaleString()} = ${rankForScore(winner.score)}, same rank ladder as Solo.`;
      setTimeout(() => $('player-name').focus(), 1100);
    } else {
      $('save-row').style.display = 'none';
      $('save-note').textContent = 'Dead heat even after tie-breaks — no winner, no wall entry. Rematch?';
    }
  } else {
    const rank = rankForScore(a.score);
    const next = nextRank(a.score);
    $('result-kicker').textContent = 'YOUR RANK';
    $('result-title').textContent = rank.toUpperCase();
    $('result-score').textContent = a.score.toLocaleString();
    addStat(`${accuracy(a.hits, a.shots)}%`, 'ACCURACY');
    addStat(`${a.maxCombo}`, 'MAX COMBO');
    addStat(`${a.hits}`, 'ORBS HIT');
    $('save-row').style.display = 'flex';
    $('btn-save').disabled = false;
    $('save-note').textContent = next
      ? `${(next.min - a.score).toLocaleString()} points short of ${next.title}. One more run?`
      : 'Top rank. The wall is yours — defend it.';
    const daily = loadDaily();
    if (a.score > daily.best) {
      saveDaily({ day: todayKey(), best: a.score });
    }
    setTimeout(() => $('player-name').focus(), 350);
  }
  game.lastResult = {
    mode: game.mode,
    title: $('result-title').textContent,
    scoreText: $('result-score').textContent,
    players: game.players.map((pl) => ({
      label: pl.label, score: pl.score,
      accuracy: accuracy(pl.hits, pl.shots), maxCombo: pl.maxCombo,
    })),
    day: todayKey(),
  };
  show('results');
  renderBoard();
}

function toMenu() {
  poke();
  game.state = 'menu';
  game.players = [];
  renderBoard();
  show('menu');
}

/* -------------------------------------------------------------- spawning */
function spawnTarget(p, anywhere = false, spec = null) {
  const d = difficultyAt(game.elapsed, ROUND_SECONDS);
  const r = spec?.r ?? (d.radiusMin + Math.random() * (d.radiusMax - d.radiusMin));
  const roll = Math.random();
  const type = spec?.type ?? (roll < d.goldChance ? 'gold' : roll < d.goldChance + d.trapChance ? 'trap' : 'normal');
  const pad = r + 14;
  const topPad = 118; // keep targets clear of the HUD
  const relX = spec?.relX ?? (pad + Math.random() * Math.max(10, p.region.w - pad * 2));
  const y = spec?.y ?? (topPad + pad + Math.random() * Math.max(10, p.region.h - topPad - pad * 2));
  const t = {
    x: p.region.x + Math.min(p.region.w - pad, Math.max(pad, relX)), y,
    r: type === 'gold' ? r * 0.78 : r, type,
    born: performance.now(),
    life: (type === 'gold' ? d.lifetimeMs * 0.72 : d.lifetimeMs) * (game.demo ? 14 : 1),
    drift: spec?.drift ?? (Math.random() - 0.5) * 26,
    wobble: Math.random() * Math.PI * 2,
    anywhere,
  };
  p.targets.push(t);
  return { r, type, relX, y, drift: t.drift };
}
/** Duel fairness: both sides get the mirrored orb at the same instant —
 *  same type, size, height and mirrored position. Skill decides, not luck. */
function spawnMirrored() {
  const [a, b] = game.players;
  const spec = spawnTarget(a, true);
  spawnTarget(b, true, { ...spec, relX: b.region.w - spec.relX, drift: -spec.drift });
}

function burst(p, x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 260;
    p.particles.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 40,
      life: 0.45 + Math.random() * 0.35, age: 0,
      r: 2 + Math.random() * 3.5, color,
    });
  }
  p.rings.push({ x, y, age: 0, color });
}

function popup(p, x, y, text, color) {
  p.popups.push({ x, y, text, color, age: 0 });
}

/* ----------------------------------------------------------------- input */
function handleTap(x, y) {
  if (game.state === 'menu' || game.state === 'results') {
    // Booth auto-reset: nobody playing -> attract screen pulls the next pair in.
    if (!game.demo && !game.boardOnly
        && performance.now() - game.lastInput > ATTRACT_AFTER_MS) toAttract();
    return;
  }
  if (game.state !== 'playing') return;
  const p = game.mode === 'duel'
    ? game.players[x < W / 2 ? 0 : 1]
    : game.players[0];
  if (!p) return;
  p.shots++;
  // Topmost (most recently spawned) target wins the tap.
  for (let i = p.targets.length - 1; i >= 0; i--) {
    const t = p.targets[i];
    const dx = x - t.x, dy = y - t.y;
    if (dx * dx + dy * dy <= (t.r + 8) * (t.r + 8)) {
      p.targets.splice(i, 1);
      if (t.type === 'trap') {
        p.score = Math.max(0, p.score + pointsForHit('trap', p.combo));
        p.combo = 0;
        p.flash = 0.35; p.flashColor = '239,68,68';
        game.shake = Math.max(game.shake, 7);
        popup(p, t.x, t.y - t.r, '−150', '#fca5a5');
        burst(p, t.x, t.y, '#ef4444', 20);
        sfxTrap();
      } else {
        const pts = pointsForHit(t.type, p.combo);
        p.score += pts;
        p.combo++;
        p.maxCombo = Math.max(p.maxCombo, p.combo);
        p.hits++;
        const mult = multiplierForCombo(p.combo - 1);
        popup(p, t.x, t.y - t.r, `+${pts}${mult > 1 ? ` ×${mult}` : ''}`,
          t.type === 'gold' ? '#fde68a' : '#bae6fd');
        burst(p, t.x, t.y, t.type === 'gold' ? '#facc15' : p.orb[1], t.type === 'gold' ? 26 : 15);
        if (t.type === 'gold') sfxGold(); else sfxHit(p.combo);
      }
      return;
    }
  }
  // Clean miss: combo breaks — accuracy is a skill, not a suggestion.
  if (p.combo >= 5) popup(p, x, y - 18, 'COMBO LOST', '#93c5fd');
  p.combo = 0;
  sfxMiss();
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { canvas.setPointerCapture(e.pointerId); } catch { /* mouse/no capture */ }
  handleTap(e.clientX, e.clientY);
});

/* ------------------------------------------------------------ score card */
// A shareable PNG of the result — booth fans photograph/share these, and the
// card doubles as the still frame at the end of the demo video.
function downloadScoreCard() {
  const r = game.lastResult;
  if (!r) return;
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 675;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 675);
  bg.addColorStop(0, '#071a33'); bg.addColorStop(0.55, '#04101f'); bg.addColorStop(1, '#020913');
  g.fillStyle = bg; g.fillRect(0, 0, 1200, 675);
  g.strokeStyle = 'rgba(56,189,248,0.55)'; g.lineWidth = 4;
  g.strokeRect(24, 24, 1152, 627);
  g.textAlign = 'center';
  g.fillStyle = '#7dd3fc'; g.font = '800 30px system-ui, sans-serif';
  g.fillText('SKY LIMIT: DUEL DASH', 600, 105);
  g.fillStyle = '#bae6fd'; g.font = '700 24px system-ui, sans-serif';
  g.fillText(r.mode === 'duel' ? 'SAME-SCREEN DUEL · WINNER STAYS' : 'SOLO RUN · 60 SECONDS', 600, 170);
  g.fillStyle = '#ffffff'; g.font = '900 84px system-ui, sans-serif';
  g.fillText(r.title, 600, 262);
  g.fillStyle = '#fde68a'; g.font = '900 120px system-ui, sans-serif';
  g.fillText(r.scoreText, 600, 402);
  g.font = '800 32px system-ui, sans-serif';
  if (r.mode === 'duel') {
    const [a, b] = r.players;
    g.fillStyle = '#38bdf8';
    g.fillText(`P1 accuracy ${a.accuracy}% · best combo x${multiplierForCombo(a.maxCombo)}`, 600, 478);
    g.fillStyle = '#f0abfc';
    g.fillText(`P2 accuracy ${b.accuracy}% · best combo x${multiplierForCombo(b.maxCombo)}`, 600, 528);
  } else {
    const a = r.players[0];
    g.fillStyle = '#bae6fd';
    g.fillText(`Accuracy ${a.accuracy}% · Max combo ${a.maxCombo}`, 600, 492);
  }
  g.fillStyle = '#93c5fd'; g.font = '700 24px system-ui, sans-serif';
  g.fillText(`Two fans. One screen. Sixty seconds. · ${r.day}`, 600, 606);
  const a = document.createElement('a');
  a.download = `duel-dash-score-${r.day}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
}

/* ---------------------------------------------------------------- update */
function update(dt) {
  if (game.state === 'countdown') {
    game.countdownT -= dt;
    const n = Math.ceil(game.countdownT);
    if (n !== game.lastCount && n >= 1) {
      game.lastCount = n;
      const el = $('count-num');
      el.textContent = n;
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      sfxCount(false);
    }
    if (game.countdownT <= 0) {
      game.state = 'playing';
      show(null);
      sfxCount(true);
      // Opening rhythm: arena is alive from second one (solo 3, duel 2/side).
      if (game.mode === 'duel') { spawnMirrored(); spawnMirrored(); }
      else for (let i = 0; i < 3; i++) spawnTarget(game.players[0], true);
      for (const p of game.players) p.spawnTimer = 350;
    }
    return;
  }
  if (game.state === 'menu' || game.state === 'results') {
    // Booth auto-reset: nobody playing -> attract screen pulls the next pair in.
    if (!game.demo && !game.boardOnly
        && performance.now() - game.lastInput > ATTRACT_AFTER_MS) toAttract();
    return;
  }
  if (game.state !== 'playing') return;

  if (!game.demo) {
    game.elapsed += dt;
    game.timeLeft = Math.max(0, ROUND_SECONDS - game.elapsed);
    if (game.timeLeft <= 0) { endGame(); return; }
  }

  const now = performance.now();
  const d = difficultyAt(game.elapsed, ROUND_SECONDS);
  if (game.mode === 'duel') {
    const a = game.players[0];
    a.spawnTimer -= dt * 1000;
    if (a.spawnTimer <= 0 && game.players.every((p) => p.targets.length < d.maxTargets)) {
      spawnMirrored();
      a.spawnTimer = d.spawnMs * (0.75 + Math.random() * 0.5);
    }
  }
  for (const p of game.players) {
    if (game.mode !== 'duel') {
      p.spawnTimer -= dt * 1000;
      if (p.spawnTimer <= 0 && p.targets.length < d.maxTargets) {
        spawnTarget(p);
        p.spawnTimer = d.spawnMs * (0.75 + Math.random() * 0.5);
      }
    }
    for (let i = p.targets.length - 1; i >= 0; i--) {
      const t = p.targets[i];
      t.x += t.drift * dt;
      t.x = Math.min(p.region.x + p.region.w - t.r, Math.max(p.region.x + t.r, t.x)); // never crosses divider
      t.wobble += dt * 3;
      if (now - t.born > t.life) {
        p.targets.splice(i, 1);
        if (t.type !== 'trap' && p.combo > 0) {
          p.combo = 0; // letting an orb fade breaks the streak
          popup(p, t.x, t.y, 'FADED', '#64748b');
        }
      }
    }
    p.flash = Math.max(0, p.flash - dt);
    updateFx(p, dt);
  }
  game.shake = Math.max(0, game.shake - dt * 26);
}

function updateFx(p, dt) {
  for (let i = p.particles.length - 1; i >= 0; i--) {
    const q = p.particles[i];
    q.age += dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 520 * dt;
    if (q.age > q.life) p.particles.splice(i, 1);
  }
  for (let i = p.rings.length - 1; i >= 0; i--) {
    p.rings[i].age += dt;
    if (p.rings[i].age > 0.4) p.rings.splice(i, 1);
  }
  for (let i = p.popups.length - 1; i >= 0; i--) {
    const q = p.popups[i];
    q.age += dt; q.y -= 46 * dt;
    if (q.age > 0.85) p.popups.splice(i, 1);
  }
}

/* ------------------------------------------------------------------ draw */
const bgOrbs = Array.from({ length: 26 }, () => ({
  x: Math.random(), y: Math.random(), r: 14 + Math.random() * 70,
  sp: 0.004 + Math.random() * 0.012, a: 0.04 + Math.random() * 0.09,
}));

function drawBackground(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#071a33');
  g.addColorStop(0.55, '#04101f');
  g.addColorStop(1, '#020913');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Perspective sky-grid floor glow.
  ctx.strokeStyle = 'rgba(56,189,248,0.10)';
  ctx.lineWidth = 1;
  const horizon = H * 0.72;
  for (let i = 0; i <= 16; i++) {
    const x = (W / 16) * i;
    ctx.beginPath(); ctx.moveTo(W / 2 + (x - W / 2) * 0.24, horizon); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const y = horizon + Math.pow(i / 6, 1.7) * (H - horizon);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  for (const o of bgOrbs) {
    const y = ((o.y - now * 0.00001 * o.sp * 60) % 1 + 1) % 1;
    const rg = ctx.createRadialGradient(o.x * W, y * H, 0, o.x * W, y * H, o.r);
    rg.addColorStop(0, `rgba(56,189,248,${o.a})`);
    rg.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(o.x * W, y * H, o.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTarget(t, now, p) {
  const age = Math.min(1, (now - t.born) / t.life);
  const appear = Math.min(1, (now - t.born) / 130);
  const shrink = age > 0.72 ? Math.max(0.2, 1 - (age - 0.72) / 0.28 * 0.55) : 1;
  const r = Math.max(1, t.r * appear * shrink * (1 + Math.sin(t.wobble) * 0.03));
  const colors = {
    normal: (p && p.orb) || ['#ffffff', '#22d3ee', '#0e7490'],
    gold: ['#fff7cc', '#facc15', '#b45309'],
    trap: ['#fecaca', '#ef4444', '#7f1d1d'],
  }[t.type];

  ctx.save();
  ctx.shadowColor = colors[1];
  ctx.shadowBlur = t.type === 'gold' ? 30 : 20;
  const g = ctx.createRadialGradient(t.x - r * 0.35, t.y - r * 0.35, r * 0.1, t.x, t.y, r);
  g.addColorStop(0, colors[0]); g.addColorStop(0.55, colors[1]); g.addColorStop(1, colors[2]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Inner ring + core: reads as a target from across the booth floor.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath(); ctx.arc(t.x, t.y, r * 0.58, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(t.x, t.y, r * 0.2, 0, Math.PI * 2); ctx.fill();

  if (t.type === 'trap') {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, r * 0.14); ctx.lineCap = 'round';
    const s = r * 0.34;
    ctx.beginPath();
    ctx.moveTo(t.x - s, t.y - s); ctx.lineTo(t.x + s, t.y + s);
    ctx.moveTo(t.x + s, t.y - s); ctx.lineTo(t.x - s, t.y + s);
    ctx.stroke();
  }
  if (t.type === 'gold') {
    ctx.fillStyle = '#fff7cc';
    ctx.font = `900 ${Math.round(r * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', t.x, t.y + 1);
  }
  // Lifetime ring: fair warning before an orb fades.
  ctx.strokeStyle = age > 0.72 ? 'rgba(248,113,113,0.9)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(t.x, t.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - age));
  ctx.stroke();
}

function drawHud(p) {
  const cx = p.region.x + p.region.w / 2;
  const frenzy = game.timeLeft <= 10 && game.state === 'playing';
  ctx.textAlign = 'center';

  // Timer (shared, drawn once in solo; centre line in duel)
  if (p.index === 0) {
    const tx = game.mode === 'duel' ? W / 2 : cx;
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillStyle = frenzy ? '#fca5a5' : '#ffffff';
    ctx.shadowColor = frenzy ? 'rgba(239,68,68,.8)' : 'rgba(56,189,248,.8)';
    ctx.shadowBlur = 22;
    ctx.fillText(Math.ceil(game.timeLeft).toString(), tx, 78);
    ctx.shadowBlur = 0;
    if (frenzy) {
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('🔥 FRENZY 🔥', tx, 112);
    }
    // Time bar
    const bw = Math.min(420, W * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(tx - bw / 2, 94, bw, 7, 4); ctx.fill();
    ctx.fillStyle = frenzy ? '#ef4444' : '#38bdf8';
    ctx.beginPath(); ctx.roundRect(tx - bw / 2, 94, bw * (game.timeLeft / ROUND_SECONDS), 7, 4); ctx.fill();
  }

  const labelX = game.mode === 'duel' ? cx : p.region.x + 92;
  const align = game.mode === 'duel' ? 'center' : 'left';
  ctx.textAlign = align;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillStyle = p.accent;
  ctx.fillText(game.mode === 'duel' ? p.label : 'SCORE', labelX, 66);
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p.score.toLocaleString(), labelX, 106);

  if (p.combo >= 2) {
    const mult = multiplierForCombo(p.combo);
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillStyle = mult >= 4 ? '#fde68a' : '#bae6fd';
    ctx.fillText(`COMBO ${p.combo}  ×${mult}`, labelX, 134);
  }
}

function draw(now) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(now);

  if (game.mode === 'duel' && game.players.length === 2 && game.state !== 'menu') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(103,232,249,0.95)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(240,171,252,0.95)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#67e8f9'; ctx.fillText('P1', W / 4, H - 26);
    ctx.fillStyle = '#f0abfc'; ctx.fillText('P2', (3 * W) / 4, H - 26);
  }

  for (const p of game.players) {
    if (p.flash > 0) {
      ctx.fillStyle = `rgba(${p.flashColor},${p.flash * 0.55})`;
      ctx.fillRect(p.region.x, 0, p.region.w, H);
    }
    for (const t of p.targets) drawTarget(t, now, p);
    for (const q of p.particles) {
      ctx.globalAlpha = 1 - q.age / q.life;
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const ring of p.rings) {
      ctx.globalAlpha = 1 - ring.age / 0.4;
      ctx.strokeStyle = ring.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, 14 + ring.age * 190, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const q of p.popups) {
      ctx.globalAlpha = 1 - q.age / 0.85;
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillStyle = q.color;
      ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8;
      ctx.fillText(q.text, q.x, q.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    if (game.state === 'playing' || game.state === 'paused' || game.state === 'countdown') drawHud(p);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ loop */
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  update(dt);
  draw(ts);
  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------- wiring */
$('btn-solo').addEventListener('click', () => { sfxClick(); startGame('solo'); });
$('btn-duel').addEventListener('click', () => { sfxClick(); startGame('duel'); });
$('btn-board').addEventListener('click', () => { sfxClick(); poke(); toBoard(); });
$('btn-board-back').addEventListener('click', () => { sfxClick(); toMenu(); });
$('btn-card').addEventListener('click', () => { sfxClick(); poke(); downloadScoreCard(); });
$('attract').addEventListener('pointerdown', () => { sfxClick(); toMenu(); });
window.addEventListener('pointerdown', poke);
window.addEventListener('keydown', poke);
$('btn-again').addEventListener('click', () => { sfxClick(); startGame(game.mode); });
$('btn-menu').addEventListener('click', () => { sfxClick(); toMenu(); });
$('btn-quit').addEventListener('click', () => { sfxClick(); toMenu(); });
$('btn-resume').addEventListener('click', () => {
  if (game.state === 'paused') { game.state = 'playing'; show(null); }
});
$('btn-pause').addEventListener('click', togglePause);
$('btn-mute').addEventListener('click', () => {
  $('btn-mute').textContent = setMuted(!isMuted()) ? '🔇' : '🔊';
});
$('btn-save').addEventListener('click', saveScore);
$('player-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveScore();
  e.stopPropagation();
});

function saveScore() {
  if (game.saved) return;
  const scorer = game.mode === 'duel' ? game.duelWinner : game.players[0];
  if (!scorer) return;
  const fallback = game.mode === 'duel' ? scorer.label : 'PLAYER';
  const name = ($('player-name').value.trim() || fallback).toUpperCase().slice(0, 10);
  const board = insertScore(loadBoard(), { name, score: scorer.score, day: todayKey(), mode: game.mode });
  saveBoard(board);
  game.saved = true;
  $('btn-save').disabled = true;
  const place = board.findIndex((e) => e.name === name && e.score === scorer.score) + 1;
  $('save-note').textContent = place > 0
    ? `Saved — you are #${place} on the booth wall.`
    : 'Saved. The wall keeps only the top 10 — run it back.';
  renderBoard();
}

function togglePause() {
  if (game.state === 'playing') { game.state = 'paused'; show('paused'); }
  else if (game.state === 'paused') { game.state = 'playing'; show(null); }
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') togglePause();
  else if (k === 'm') $('btn-mute').click();
  else if (game.state === 'menu' && k === 'enter') startGame('solo');
  else if (game.state === 'menu' && k === 'd') startGame('duel');
  else if (game.state === 'results' && k === 'r' && performance.now() - (game.resultsAt || 0) > 1000) startGame(game.mode);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') togglePause();
});

/* ------------------------------------------------------------------ boot */
resize();
renderBoard();
show('menu');
requestAnimationFrame(frame);

// Booth hooks: ?board=1 = second-screen scoreboard (live-updates via storage
// events when the game screen saves a score). ?demo=* = attract/screenshot.
const params = new URLSearchParams(location.search);
if (params.get('board') === '1' || params.get('demo') === 'board') {
  game.boardOnly = params.get('board') === '1';
  if (params.get('demo') === 'board' && loadBoard().length === 0) {
    // Screenshot seed only; a real scoreboard reads the saved wall as-is.
    saveBoard([
      { name: 'NOVA', score: 12450, day: todayKey() },
      { name: 'KAI', score: 10980, day: todayKey() },
      { name: 'RIN', score: 9420, day: todayKey() },
      { name: 'JUN', score: 8310, day: todayKey() },
      { name: 'MIO', score: 7200, day: todayKey() },
    ]);
  }
  toBoard();
}
window.addEventListener('storage', (e) => {
  if (e.key === BOARD_KEY || e.key === DAILY_KEY) renderBoard();
});
boardChannel?.addEventListener('message', renderBoard); // second screen stays in sync
if (params.get('demo') === 'attract') {
  game.demo = true;
  if (loadBoard().length === 0) {
    saveBoard([
      { name: 'NOVA', score: 12450, day: todayKey() },
      { name: 'KAI', score: 10980, day: todayKey() },
      { name: 'RIN', score: 9420, day: todayKey() },
    ]);
  }
  toAttract();
}
if (params.get('demo') === 'solo' || params.get('demo') === 'duel') {
  // Booth attract / screenshot mode: clock frozen, orbs linger, scores seeded
  // so the HUD shows a mid-run state. Normal play never sets this flag.
  game.demo = true;
  startGame(params.get('demo'), { skipCountdown: true, startElapsed: params.get('demo') === 'duel' ? 24 : 18 });
  const seeds = [[3400, 12], [2650, 8]];
  game.players.forEach((p, i) => { p.score = seeds[i][0]; p.combo = seeds[i][1]; p.maxCombo = seeds[i][1]; });
}
window.__dueldash = { game, startGame, handleTap, toAttract, toBoard, downloadScoreCard, endGame };
