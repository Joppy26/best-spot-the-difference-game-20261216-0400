// The Clockwork Conservatory: a spot-the-difference game in three scenes.
//
// Two near-identical glasshouse pictures sit side by side. The right-hand
// copy hides 12 planted changes per scene (see scenes.js); click either
// panel to mark one and a brass ring appears on both. Wrong clicks cost
// score and time, hints are limited, and each scene is against the clock.
//
// Everything is drawn in code (art.js), sounds are WebAudio oscillators
// (audio.js), and the game makes no network requests: it runs offline from
// static files. Keyboard play: arrows move a crosshair, Tab switches panel,
// Enter marks, H hint, P pause, M mute, R restart, Space starts/continues.
//
// Screenshot mode: ?shot=1..4 loads a fixed mid-game state (found markers,
// remaining counter, a live hint, the completion card) so screenshots are
// real renders of this code with a frozen clock. Normal play is unaffected.

import { SCENES, PANEL_W, PANEL_H, TOTAL_DIFFERENCES } from './scenes.js';
import { drawScene } from './art.js';
import {
  unlockAudio, setMuted, isMuted,
  playFound, playWrong, playHint, playClick, playComplete, playTimeUp,
} from './audio.js';

const W = 1280;
const H = 720;
const PANELS = [
  { x: 20, y: 86, label: 'ORIGINAL' },
  { x: 660, y: 86, label: 'THE COPY' },
];
const HINTS_PER_SCENE = 3;
const POINTS_PER_FIND = 100;
const WRONG_SCORE_PENALTY = 25;
const WRONG_TIME_PENALTY = 5;
const HINT_SCORE_PENALTY = 50;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
window.addEventListener('error', (e) => {
  statusEl.textContent = 'ERROR: ' + (e.message || 'unknown');
});

// --- Game state -------------------------------------------------------------
const game = {
  mode: 'title',            // title | playing | paused | levelComplete | gameComplete | timeUp
  sceneIndex: 0,
  found: new Set(),         // difference ids found in the current scene
  score: 0,
  scoreAtSceneStart: 0,
  timeLeft: SCENES[0].timeLimit,
  totalTimeUsed: 0,
  hintsLeft: HINTS_PER_SCENE,
  hintId: null,
  hintUntil: 0,             // animation-clock seconds
  wrongMarks: [],           // {x, y, side, at}
  message: '',
  messageGood: true,
  crosshair: { x: PANEL_W / 2, y: PANEL_H / 2, side: 0, visible: false },
  lastBonus: 0,
  shotMode: false,
};

const scene = () => SCENES[game.sceneIndex];
const remaining = () => scene().differences.length - game.found.size;

function announce(text) { statusEl.textContent = text; }

function setMessage(text, good = true) {
  game.message = text;
  game.messageGood = good;
  announce(text);
}

function startScene(index, keepScore) {
  game.sceneIndex = index;
  game.found = new Set();
  game.timeLeft = scene().timeLimit;
  game.hintsLeft = HINTS_PER_SCENE;
  game.hintId = null;
  game.wrongMarks = [];
  if (!keepScore) { game.score = 0; game.totalTimeUsed = 0; }
  game.scoreAtSceneStart = game.score;
  game.mode = 'playing';
  setMessage(scene().title + ': find all ' + scene().differences.length + ' differences.');
}

function startGame() {
  unlockAudio();
  playClick();
  startScene(0, false);
}

function completeScene() {
  game.lastBonus = Math.ceil(game.timeLeft) * 2;
  game.score += game.lastBonus;
  game.totalTimeUsed += scene().timeLimit - game.timeLeft;
  playComplete();
  if (game.sceneIndex === SCENES.length - 1) {
    game.mode = 'gameComplete';
    setMessage('Every difference found. The conservatory ticks on.');
  } else {
    game.mode = 'levelComplete';
    setMessage(scene().title + ' complete. Time bonus +' + game.lastBonus + '.');
  }
}

// One guess in panel coordinates. Returns 'found' | 'already' | 'wrong'.
// A few difference radii overlap on purpose (the fern bloom sits beside its
// sign), so the nearest centre wins rather than the first match in the list.
// Coordinates are panel-local (callers subtract the panel origin first), so
// both panels share one coordinate space and a click on either side matches
// the same difference; side is only kept to record where a wrong mark fell.
// The search deliberately includes already-found differences: if the nearest
// centre is one of those, the guess returns 'already' with no penalty instead
// of falling through to the wrong-click branch below.
function guess(x, y, side, now) {
  if (game.mode !== 'playing') return 'wrong';
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of scene().differences) {
    const d = Math.hypot(x - diff.x, y - diff.y);
    if (d <= diff.r && d < nearestDist) { nearest = diff; nearestDist = d; }
  }
  if (nearest && game.found.has(nearest.id)) {
    setMessage('Already found: ' + nearest.name + '.', true);
    return 'already';
  }
  if (nearest) {
    game.found.add(nearest.id);
    game.score += POINTS_PER_FIND;
    if (game.hintId === nearest.id) game.hintId = null;
    playFound(game.found.size);
    setMessage('Found: ' + nearest.name + '  (+' + POINTS_PER_FIND + ')  ·  ' +
      remaining() + (remaining() === 1 ? ' to go.' : ' to go.'));
    if (remaining() === 0) completeScene();
    return 'found';
  }
  game.score = Math.max(0, game.score - WRONG_SCORE_PENALTY);
  game.timeLeft = Math.max(0, game.timeLeft - WRONG_TIME_PENALTY);
  game.wrongMarks.push({ x, y, side, at: now });
  playWrong();
  setMessage('Not a difference. -' + WRONG_SCORE_PENALTY + ' points, -' +
    WRONG_TIME_PENALTY + ' seconds.', false);
  if (game.timeLeft <= 0) timeUp();
  return 'wrong';
}

function useHint(now) {
  if (game.mode !== 'playing') return;
  if (game.hintsLeft <= 0) {
    setMessage('No hints left in this scene.', false);
    return;
  }
  const target = scene().differences.find((d) => !game.found.has(d.id));
  if (!target) return;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - HINT_SCORE_PENALTY);
  game.hintId = target.id;
  game.hintUntil = now + 3;
  playHint();
  setMessage('Hint: look inside the pink ring. (-' + HINT_SCORE_PENALTY + ' points)');
}

function timeUp() {
  game.mode = 'timeUp';
  playTimeUp();
  setMessage('Time up. ' + remaining() + ' differences stayed hidden.', false);
}

function togglePause() {
  if (game.mode === 'playing') { game.mode = 'paused'; setMessage('Paused.'); }
  else if (game.mode === 'paused') { game.mode = 'playing'; setMessage('Back to the glasshouse.'); }
}

function toggleMute() {
  setMuted(!isMuted());
  setMessage(isMuted() ? 'Sound off.' : 'Sound on.');
}

// --- Screenshot states --------------------------------------------------------
// Fixed, readable mid-game states for the entry screenshots. The animation
// clock is frozen in shot mode so every render is identical.
function loadShot(n) {
  game.shotMode = true;
  const plans = {
    1: { scene: 0, found: ['sun-rays', 'clock-hands', 'butterfly', 'jar-stars', 'watering-can'],
         score: 500, timeLeft: 172, hintsLeft: 3,
         message: 'Found: Watering can turned blue  (+100)  ·  7 to go.' },
    2: { scene: 1, found: ['gear-left', 'lantern-lit', 'orchid-left', 'teacup'],
         score: 350, timeLeft: 141, hintsLeft: 2, hint: 'clock-hands',
         message: 'Hint: look inside the pink ring. (-50 points)' },
    3: { scene: 2, found: ['gear-metal', 'moon-phase', 'owl-eyes', 'sign-text', 'glow-orchid', 'jar-stars'],
         score: 1150, timeLeft: 198, hintsLeft: 2,
         message: 'Found: Glow orchid turned cyan  (+100)  ·  6 to go.' },
    4: { scene: 2, found: SCENES[2].differences.map((d) => d.id),
         score: 2140, timeLeft: 96, hintsLeft: 1, complete: true,
         message: 'Every difference found. The conservatory ticks on.' },
  };
  const plan = plans[n] || plans[1];
  game.sceneIndex = plan.scene;
  game.found = new Set(plan.found);
  game.score = plan.score;
  game.timeLeft = plan.timeLeft;
  game.hintsLeft = plan.hintsLeft;
  game.hintId = plan.hint || null;
  game.hintUntil = Infinity;
  game.totalTimeUsed = 402;
  game.lastBonus = 192;
  game.mode = plan.complete ? 'gameComplete' : 'playing';
  game.message = plan.message;
  game.messageGood = true;
}

// --- Drawing ------------------------------------------------------------------
const buttons = [
  { id: 'hint', label: () => 'Hint (' + game.hintsLeft + ')', x: 902, y: 19, w: 104, h: 36 },
  { id: 'pause', label: () => (game.mode === 'paused' ? 'Resume' : 'Pause'), x: 1014, y: 19, w: 84, h: 36 },
  { id: 'sound', label: () => (isMuted() ? 'Sound off' : 'Sound on'), x: 1106, y: 19, w: 88, h: 36 },
  { id: 'restart', label: () => 'Restart', x: 1202, y: 19, w: 64, h: 36 },
];

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function drawHeader() {
  ctx.fillStyle = '#17352f';
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 72, W, 3);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 21px Georgia, "Times New Roman", serif';
  ctx.fillText('The Clockwork Conservatory', 20, 24);
  ctx.fillStyle = '#bfe8dd';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(scene().title + '  ·  ' + scene().subtitle, 20, 52);

  // The remaining counter: the number the whole game is about.
  const label = remaining() + (remaining() === 1 ? ' to find' : ' to find');
  ctx.beginPath(); ctx.roundRect(486, 12, 196, 50, 25);
  ctx.fillStyle = remaining() === 0 ? '#3f8f5f' : '#fdf6e0'; ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = remaining() === 0 ? '#ffffff' : '#17352f';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 584, 38);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Score ' + game.score, 706, 24);
  ctx.fillStyle = game.timeLeft <= 30 && game.mode === 'playing' ? '#ff9d8a' : '#bfe8dd';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Time ' + formatTime(game.timeLeft), 706, 52);

  for (const b of buttons) {
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = '#234e45'; ctx.fill();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fdf6e0';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label(), b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  ctx.textAlign = 'left';
}

function drawPanel(panel, variant, t, now) {
  // Brass frame and label tab.
  ctx.beginPath(); ctx.roundRect(panel.x - 4, panel.y - 4, PANEL_W + 8, PANEL_H + 8, 12);
  ctx.fillStyle = '#8a6420'; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(panel.x, panel.y, PANEL_W, PANEL_H, 9); ctx.clip();
  ctx.translate(panel.x, panel.y);
  drawScene(ctx, scene(), variant, t);

  // Found markers: a brass ring on BOTH panels, with a tick badge.
  for (const diff of scene().differences) {
    if (!game.found.has(diff.id)) continue;
    const r = Math.min(diff.r, 40);
    ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 3.4; ctx.stroke();
    const bx = diff.x + r * 0.72, by = diff.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#3f8f5f'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1.5, by + 4); ctx.lineTo(bx + 5.5, by - 4);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
  }

  // Hint ring: pulsing pink dashes on both panels.
  if (game.hintId && now < game.hintUntil) {
    const diff = scene().differences.find((d) => d.id === game.hintId);
    if (diff && !game.found.has(diff.id)) {
      const pulse = 44 + Math.sin(t * 5) * 7;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 30; ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(diff.x, diff.y, pulse + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }

  // Wrong-click crosses, fading over a second.
  for (const mark of game.wrongMarks) {
    const age = now - mark.at;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = '#e23b3b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mark.x - 13, mark.y - 13); ctx.lineTo(mark.x + 13, mark.y + 13);
    ctx.moveTo(mark.x + 13, mark.y - 13); ctx.lineTo(mark.x - 13, mark.y + 13);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Keyboard crosshair (bright on the active panel, faint mirror opposite).
  if (game.crosshair.visible && game.mode === 'playing') {
    const active = (variant === game.crosshair.side);
    ctx.globalAlpha = active ? 1 : 0.4;
    ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = 2.6;
    const { x, y } = game.crosshair;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y);
    ctx.moveTo(x + 8, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 8);
    ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 26);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Label tab.
  ctx.beginPath(); ctx.roundRect(panel.x + 12, panel.y + 10, 104, 26, 13);
  ctx.fillStyle = 'rgba(23,53,47,0.82)'; ctx.fill();
  ctx.fillStyle = '#fdf6e0';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(panel.label, panel.x + 64, panel.y + 24);
  ctx.textAlign = 'left';
}

function drawFooter() {
  ctx.fillStyle = '#17352f';
  ctx.fillRect(0, 590, W, H - 590);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 590, W, 3);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = game.messageGood ? '#fdf6e0' : '#ff9d8a';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(game.message, 20, 614);
  ctx.fillStyle = '#bfe8dd';
  ctx.font = '14px Georgia, serif';
  const foundText = 'Found ' + game.found.size + ' of ' + scene().differences.length +
    '  ·  click either panel  ·  H hint  ·  P pause  ·  M mute  ·  R restart';
  ctx.textAlign = 'right';
  ctx.fillText(foundText, W - 20, 614);
  ctx.textAlign = 'left';

  // Found-list chips; still-hidden differences show as quiet question marks.
  let cx = 20, cy = 632, chipIndex = 0;
  ctx.font = '14.5px Georgia, serif';
  for (const diff of scene().differences) {
    const found = game.found.has(diff.id);
    const text = found ? '✓ ' + diff.name : '? ? ?';
    const w = Math.ceil(ctx.measureText(text).width) + 24;
    if (chipIndex === 6 || cx + w > W - 16) { cx = 20; cy += 40; }
    chipIndex += 1;
    ctx.beginPath(); ctx.roundRect(cx, cy, w, 32, 16);
    ctx.fillStyle = found ? '#3f8f5f' : '#234e45'; ctx.fill();
    if (found) { ctx.strokeStyle = '#bfe8dd'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = found ? '#ffffff' : '#7fa89c';
    ctx.fillText(text, cx + 12, cy + 16.5);
    cx += w + 9;
  }
}

function drawCard(title, lines, buttonLabel) {
  ctx.fillStyle = 'rgba(13,26,23,0.62)';
  ctx.fillRect(0, 74, W, H - 74);
  const cw = 660, ch = 216 + lines.length * 30, cx = (W - cw) / 2, cy = (H - ch) / 2 + 24;
  ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 18);
  ctx.fillStyle = '#fdf6e0'; ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(cx + 12, cy + 12, cw - 24, ch - 24, 12);
  ctx.strokeStyle = '#2e6f63'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#17352f';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText(title, W / 2, cy + 58);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#3c5a52';
  lines.forEach((lineText, i) => ctx.fillText(lineText, W / 2, cy + 118 + i * 30));
  // Action button (also Space / Enter / click anywhere on the card).
  const bw = 280, bh = 54, bx = (W - bw) / 2, by = cy + ch - 92;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 27);
  ctx.fillStyle = '#2e6f63'; ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(buttonLabel, W / 2, by + bh / 2 + 1);
  ctx.textAlign = 'left';
  return { x: bx, y: by, w: bw, h: bh };
}

let cardButton = null;

function drawOverlays() {
  cardButton = null;
  if (game.mode === 'title') {
    cardButton = drawCard('The Clockwork Conservatory', [
      'A spot-the-difference game in three glasshouse scenes.',
      'The right-hand copy hides 12 changes in every scene.',
      'Click either picture to ring a difference on both.',
      'Wrong clicks cost 25 points and 5 seconds.',
      'You have 3 hints per scene. Mind the clock.',
      'Keys: arrows + Enter, Tab switches panel, H, P, M, R.',
    ], 'Start finding');
  } else if (game.mode === 'paused') {
    cardButton = drawCard('Paused', [
      'The gears hold their breath.',
      scene().title + '  ·  ' + remaining() + ' still to find.',
      'Score ' + game.score + '  ·  Time ' + formatTime(game.timeLeft),
    ], 'Resume');
  } else if (game.mode === 'levelComplete') {
    cardButton = drawCard('Scene complete', [
      scene().title + ' is ticking true again.',
      'All ' + scene().differences.length + ' differences found.',
      'Time bonus +' + game.lastBonus + '  ·  Score ' + game.score,
      'Next: ' + SCENES[game.sceneIndex + 1].title,
    ], 'Next scene');
  } else if (game.mode === 'gameComplete') {
    cardButton = drawCard('The conservatory ticks on', [
      'All ' + TOTAL_DIFFERENCES + ' differences across three scenes, found.',
      'Final score ' + game.score + '  ·  time used ' + formatTime(game.totalTimeUsed),
      'The songbird approves. The orchids say nothing.',
    ], 'Play again');
  } else if (game.mode === 'timeUp') {
    cardButton = drawCard('Time up', [
      'The light has gone from ' + scene().title + '.',
      remaining() + ' differences stayed hidden this time.',
      'Score ' + game.score,
    ], 'Try this scene again');
  }
}

function draw(t, now) {
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 0, W, H);
  drawHeader();
  drawPanel(PANELS[0], 0, t, now);
  drawPanel(PANELS[1], 1, t, now);
  drawFooter();
  drawOverlays();
}

// --- Input ----------------------------------------------------------------------
function toDesignCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
}

let animNow = 0; // seconds on the animation clock, for marks and hints

function pressButton(id) {
  unlockAudio();
  if (id === 'hint') useHint(animNow);
  else if (id === 'pause') { playClick(); togglePause(); }
  else if (id === 'sound') { toggleMute(); playClick(); }
  else if (id === 'restart') {
    playClick();
    if (game.mode === 'title' || game.mode === 'gameComplete') startGame();
    else { game.score = game.scoreAtSceneStart; startScene(game.sceneIndex, true); }
  }
}

function pressCard() {
  unlockAudio();
  playClick();
  if (game.mode === 'title' || game.mode === 'gameComplete') startGame();
  else if (game.mode === 'paused') togglePause();
  else if (game.mode === 'levelComplete') startScene(game.sceneIndex + 1, true);
  else if (game.mode === 'timeUp') { game.score = game.scoreAtSceneStart; startScene(game.sceneIndex, true); }
}

canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const { x, y } = toDesignCoords(event.clientX, event.clientY);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { pressButton(b.id); return; }
  }
  if (game.mode !== 'playing') { pressCard(); return; }
  for (let side = 0; side < 2; side++) {
    const panel = PANELS[side];
    if (x >= panel.x && x <= panel.x + PANEL_W && y >= panel.y && y <= panel.y + PANEL_H) {
      game.crosshair.visible = false;
      guess(x - panel.x, y - panel.y, side, animNow);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  unlockAudio();
  if (key === 'Tab') {
    event.preventDefault();
    game.crosshair.side = 1 - game.crosshair.side;
    game.crosshair.visible = true;
    return;
  }
  const step = event.shiftKey ? 28 : 12;
  const move = (dx, dy) => {
    game.crosshair.visible = true;
    game.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, game.crosshair.x + dx));
    game.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, game.crosshair.y + dy));
  };
  switch (key) {
    case 'ArrowLeft': event.preventDefault(); move(-step, 0); break;
    case 'ArrowRight': event.preventDefault(); move(step, 0); break;
    case 'ArrowUp': event.preventDefault(); move(0, -step); break;
    case 'ArrowDown': event.preventDefault(); move(0, step); break;
    case 'Enter':
      if (game.mode === 'playing' && game.crosshair.visible) {
        guess(game.crosshair.x, game.crosshair.y, game.crosshair.side, animNow);
      } else if (game.mode !== 'playing') pressCard();
      break;
    case ' ':
      event.preventDefault();
      if (game.mode !== 'playing') pressCard();
      break;
    case 'h': case 'H': useHint(animNow); break;
    case 'p': case 'P': togglePause(); break;
    case 'm': case 'M': toggleMute(); break;
    case 'r': case 'R': pressButton('restart'); break;
    default: break;
  }
});

// --- Main loop --------------------------------------------------------------------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) loadShot(Number(shotParam) || 1);
else setMessage('Welcome to the conservatory. Press Start finding.');

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!game.shotMode) {
    animNow += dt;
    if (game.mode === 'playing') {
      game.timeLeft -= dt;
      if (game.timeLeft <= 0) { game.timeLeft = 0; timeUp(); }
    }
    game.wrongMarks = game.wrongMarks.filter((m) => animNow - m.at <= 1);
    if (game.hintId && animNow >= game.hintUntil) game.hintId = null;
  }
  // Fit the 1280x720 design into the window, letterboxed.
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(game.shotMode ? 3.2 : animNow, game.shotMode ? 0 : animNow);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('ready');

// Small handle for automated checks: read state, drive a guess.
window.__conservatory = {
  get state() {
    return {
      mode: game.mode, sceneIndex: game.sceneIndex,
      found: [...game.found], remaining: remaining(),
      score: game.score, timeLeft: game.timeLeft, hintsLeft: game.hintsLeft,
    };
  },
  guess: (x, y, side = 0) => guess(x, y, side, animNow),
  start: startGame,
};
