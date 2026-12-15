// Boot, input and the frame loop. Mouse clicks either picture; the keyboard
// cursor (arrows/WASD, Tab to switch picture, Enter to mark) plays it fully.
import { ALL_SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { MODES, newRun, tryMark, useHint, tickRun, nextScene, sceneForMode, loadProgress, recordResult, finish } from './game.js';
import { VIEW_W, VIEW_H, PANEL_L, PANEL_R, drawPlay, drawMenu, buttonsFor, menuModeAt, menuSceneAt, viewPoint } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW_W; canvas.height = VIEW_H;

const ui = {
  screen: 'play', modeId: 'classic', sceneIndex: 4,
  progress: loadProgress(), hoverId: null, mouse: null, lens: false,
  cursor: null, recorded: false,
};
let run = newRun('classic', ALL_SCENES[4]);

function announce() {
  const left = run.scene.differences.length - run.found.size;
  status.textContent = `${run.scene.name}. ${run.found.size} found, ${left} remain. ${run.message}`;
}
function startRun(modeId, sceneIndex) {
  ui.modeId = modeId; ui.sceneIndex = sceneIndex; ui.screen = 'play'; ui.recorded = false;
  run = newRun(modeId, sceneForMode(modeId, ALL_SCENES[sceneIndex]));
  announce();
}
function markAt(x, y) {
  const result = tryMark(run, x, y);
  if (result === 'found') sfx.find(run.combo);
  else if (result === 'miss') sfx.miss();
  if (run.state !== 'playing' && !ui.recorded) {
    ui.recorded = true; recordResult(ui.progress, run);
    run.state === 'won' ? sfx.win() : sfx.lose();
  }
  announce();
}
function panelPoint(mx, my) {
  for (const [side, o] of [[0, PANEL_L], [1, PANEL_R]]) {
    const x = mx - o.x, y = my - o.y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) return { side, x, y };
  }
  return null;
}
function toView(e) {
  return viewPoint(e.clientX, e.clientY, canvas.getBoundingClientRect());
}
function pressButton(id) {
  sfx.click();
  if (id === 'hint') { if (useHint(run)) sfx.hint(); announce(); }
  else if (id === 'menu') ui.screen = 'menu';
  else if (id === 'restart') startRun(ui.modeId, ui.sceneIndex);
  else if (id === 'next') {
    if (run.mode.id === 'marathon' && run.state === 'won') { run = nextScene(run); ui.recorded = false; }
    else startRun(ui.modeId, (ui.sceneIndex + 1) % ALL_SCENES.length);
    announce();
  } else if (id === 'sound') setMuted(!isMuted());
  else if (id === 'giveup' && run.state === 'playing') { finish(run, false); markAt(-999, -999); }
}
canvas.addEventListener('pointermove', (e) => {
  ui.mouse = toView(e);
  ui.hoverId = null;
  if (ui.screen === 'play') for (const b of buttonsFor('play'))
    if (ui.mouse.x >= b.x && ui.mouse.x <= b.x + b.w && ui.mouse.y >= b.y && ui.mouse.y <= b.y + b.h) ui.hoverId = b.id;
});
canvas.addEventListener('pointerdown', (e) => {
  const p = toView(e); ui.mouse = p;
  if (ui.screen === 'menu') {
    const mi = menuModeAt(p.x, p.y), si = menuSceneAt(p.x, p.y);
    if (mi >= 0) { ui.modeId = MODES[mi].id; sfx.click(); }
    if (si >= 0) startRun(ui.modeId, si);
    return;
  }
  for (const b of buttonsFor('play'))
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id === 'zoom') { ui.lens = !ui.lens; return; }
      pressButton(b.id); return;
    }
  const hit = panelPoint(p.x, p.y);
  if (hit) { ui.cursor = null; markAt(hit.x, hit.y); }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (ui.screen === 'menu') {
    if (k === 'enter' || k === ' ') startRun(ui.modeId, ui.sceneIndex);
    if (k >= '1' && k <= '6') ui.modeId = MODES[Number(k) - 1].id;
    return;
  }
  const step = e.shiftKey ? 6 : 22;
  if (!ui.cursor && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k))
    ui.cursor = { side: 0, x: PANEL_W / 2, y: PANEL_H / 2 };
  if (ui.cursor) {
    if (k === 'arrowleft' || k === 'a') ui.cursor.x = Math.max(0, ui.cursor.x - step);
    if (k === 'arrowright' || k === 'd') ui.cursor.x = Math.min(PANEL_W, ui.cursor.x + step);
    if (k === 'arrowup' || k === 'w') ui.cursor.y = Math.max(0, ui.cursor.y - step);
    if (k === 'arrowdown' || k === 's') ui.cursor.y = Math.min(PANEL_H, ui.cursor.y + step);
    if (k === 'tab') { e.preventDefault(); ui.cursor.side = 1 - ui.cursor.side; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); markAt(ui.cursor.x, ui.cursor.y); }
  }
  if (k === 'h') pressButton('hint');
  if (k === 'z') ui.lens = true;
  if (k === 'r') pressButton('restart');
  if (k === 'n') pressButton('next');
  if (k === 'm') pressButton('sound');
  if (k === 'g') pressButton('giveup');
  if (k === 'escape') ui.screen = 'menu';
});
window.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'z') ui.lens = false; });

// Screenshot presets (?shot=1..6): real play states, several spots still
// unfound, found markers chosen on both-panels-visible difference kinds so
// the green rings match panel to panel. Shot 5 is the atlas overview.
const SHOTS = [
  { scene: 4, mode: 'classic', found: [1, 2, 4], score: 640, combo: 3, timeLeft: 168, misses: 1 },
  { scene: 25, mode: 'classic', found: [0, 3, 4, 5], score: 820, combo: 4, timeLeft: 151, misses: 0, hint: true, hintIndex: 6 },
  { scene: 59, mode: 'blitz', found: [2, 5, 7, 8], score: 1180, combo: 4, timeLeft: 47, misses: 2 },
  { scene: 39, mode: 'expert', found: [0, 3, 5], score: 420, combo: 2, timeLeft: 96, misses: 1, lens: true },
  { menu: true },
  { scene: 127, mode: 'marathon', found: [0, 1, 3, 6, 7, 9, 10], score: 2140, combo: 5, timeLeft: 132, misses: 0, chain: 3 },
];
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  const preset = SHOTS[Math.min(SHOTS.length - 1, Math.max(0, Number(params.get('shot')) - 1))];
  if (preset.menu) {
    ui.screen = 'menu'; ui.sceneIndex = 25;
    ui.progress = { stars: {}, best: 2140, played: 37 };
    ALL_SCENES.forEach((s, i) => { if (i % 3 !== 2) ui.progress.stars[s.id] = 1 + (i % 3); });
  } else {
  ui.sceneIndex = preset.scene; ui.modeId = preset.mode;
  run = newRun(preset.mode, ALL_SCENES[preset.scene]);
  run.found = new Set(preset.found);
  run.score = preset.score; run.combo = preset.combo; run.bestCombo = preset.combo;
  run.timeLeft = preset.timeLeft; run.misses = preset.misses; run.chain = preset.chain || 0;
  run.elapsed = 42; run.lastFindAt = 41;
  const first = run.scene.differences[preset.found[0]];
  run.flash = { x: first.x, y: first.y, at: 41.82, gained: 175 };
  run.message = preset.hint ? 'Hint: the ring is exact. −40 pts'
    : `Found: ${first.label}. +175 · combo ×${preset.combo}`;
  if (preset.hint) {
    run.hintTarget = run.scene.differences[preset.hintIndex]
      || run.scene.differences.find((d) => !run.found.has(d.index));
    run.hintStage = 2; run.hintUntil = 999; run.hintsLeft = 2;
  }
  if (preset.lens) {
    ui.lens = true;
    const d = run.scene.differences.find((x) => !run.found.has(x.index));
    ui.mouse = { x: PANEL_R.x + d.x, y: PANEL_R.y + d.y };
  }
  }
  announce();
} else if (params.has('menu')) ui.screen = 'menu';

let last = performance.now(), lastTickSecond = -1;
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  if (ui.screen === 'play' && !params.has('shot')) {
    tickRun(run, dt);
    const sec = Math.ceil(run.timeLeft);
    if (run.mode.seconds && sec <= 10 && sec > 0 && sec !== lastTickSecond && run.state === 'playing') {
      lastTickSecond = sec; sfx.tick();
    }
    if (run.state !== 'playing' && !ui.recorded) {
      ui.recorded = true; recordResult(ui.progress, run); sfx.lose();
    }
    drawPlay(ctx, run, { now: nowMs / 1000, hoverId: ui.hoverId, mouse: ui.mouse, lens: ui.lens, cursor: ui.cursor });
  } else if (ui.screen === 'play') {
    drawPlay(ctx, run, { now: 12.5, hoverId: null, mouse: ui.mouse, lens: ui.lens, cursor: null });
  } else drawMenu(ctx, ui);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
