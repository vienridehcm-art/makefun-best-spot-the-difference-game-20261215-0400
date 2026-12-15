// Game rules: six modes over the same 128 scenes, combo scoring, hints that
// narrow from quadrant to exact ring, medals, and a persistent atlas of stars.
import { ALL_SCENES, dailyScene } from './scenes.js';

export const MODES = [
  { id: 'classic', name: 'Classic Atlas', icon: '◉', seconds: 240, hints: 3, missPenalty: 5, blurb: '4 minutes, 3 hints, gentle penalties' },
  { id: 'blitz', name: 'Blitz', icon: '⚡', seconds: 90, hints: 1, missPenalty: 8, blurb: '90 seconds, one hint, double combo' },
  { id: 'zen', name: 'Zen Garden', icon: '❀', seconds: 0, hints: 99, missPenalty: 0, blurb: 'No clock, no penalties, pure looking' },
  { id: 'expert', name: 'Expert Eye', icon: '◎', seconds: 150, hints: 0, missPenalty: 12, blurb: 'Tight rings, no hints, 3 misses end it' },
  { id: 'daily', name: 'Daily Twin', icon: '☀', seconds: 180, hints: 2, missPenalty: 5, blurb: "Today's scene, same for everyone" },
  { id: 'marathon', name: 'Marathon', icon: '∞', seconds: 120, hints: 2, missPenalty: 6, blurb: 'Clear scenes to bank +45s, chain them' },
];
export const modeById = (id) => MODES.find((m) => m.id === id) || MODES[0];

export function newRun(modeId, scene) {
  const mode = modeById(modeId);
  return {
    mode, scene, found: new Set(), misses: 0, combo: 0, bestCombo: 0,
    score: 0, hintsLeft: mode.hints, hintStage: 0, hintTarget: null, hintUntil: 0,
    timeLeft: mode.seconds, elapsed: 0, state: 'playing', chain: 0,
    lastFindAt: -99, message: 'Find every difference — click either picture.',
    shake: 0, flash: null, reveal: false, startedAt: performance.now(),
  };
}
export const remaining = (run) => run.scene.differences.length - run.found.size;

export function tryMark(run, x, y) {
  if (run.state !== 'playing') return 'idle';
  const tight = run.mode.id === 'expert' ? 0.72 : 1;
  let best = null, bestD = 1e9;
  for (const d of run.scene.differences) {
    if (run.found.has(d.index)) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist < d.r * tight && dist < bestD) { best = d; bestD = dist; }
  }
  if (best) {
    run.found.add(best.index);
    if (run.hintTarget && run.hintTarget.index === best.index) {
      run.hintTarget = null; run.hintStage = 0;
    }
    run.combo = run.elapsed - run.lastFindAt < 12 ? run.combo + 1 : 1;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    run.lastFindAt = run.elapsed;
    const mult = run.mode.id === 'blitz' ? 2 : 1;
    const gained = Math.round((100 + run.combo * 25 + bestD) * mult);
    run.score += gained;
    run.flash = { x: best.x, y: best.y, at: run.elapsed, gained };
    run.message = `Found: ${best.label}. +${gained}${run.combo > 1 ? ` · combo ×${run.combo}` : ''}`;
    if (remaining(run) === 0) finish(run, true);
    return 'found';
  }
  run.misses++; run.combo = 0; run.shake = 0.35;
  if (run.mode.missPenalty && run.timeLeft > 0) run.timeLeft = Math.max(0, run.timeLeft - run.mode.missPenalty);
  run.message = run.mode.id === 'zen' ? 'Not there — keep looking.' :
    `No difference there. −${run.mode.missPenalty}s`;
  if (run.mode.id === 'expert' && run.misses >= 3) finish(run, false);
  return 'miss';
}

export function useHint(run) {
  if (run.state !== 'playing' || run.hintsLeft <= 0) return false;
  const open = run.scene.differences.filter((d) => !run.found.has(d.index));
  if (!open.length) return false;
  if (!run.hintTarget || run.found.has(run.hintTarget.index)) {
    run.hintTarget = open[Math.floor(Math.random() * open.length)];
    run.hintStage = 0;
  }
  if (run.hintStage === 2 && run.elapsed < run.hintUntil) {
    run.hintUntil = run.elapsed + 4; // ring already showing: extend, never re-charge
    return true;
  }
  run.hintStage = Math.min(2, run.hintStage + 1);
  run.hintUntil = run.elapsed + 4;
  // The exact ring is drawn from hintTarget, so it must stay set while the
  // ring is on screen; it clears when found (tryMark) or on the next hint.
  if (run.hintStage === 2) { run.hintsLeft--; run.score = Math.max(0, run.score - 40); }
  run.message = run.hintStage === 1 ? 'Hint: look in the glowing quarter.' : 'Hint: the ring is exact. −40 pts';
  return true;
}

export function tickRun(run, dt) {
  if (run.state !== 'playing') return;
  run.elapsed += dt;
  if (run.shake > 0) run.shake -= dt;
  if (run.mode.seconds > 0) {
    run.timeLeft -= dt;
    if (run.timeLeft <= 0) { run.timeLeft = 0; finish(run, false); }
  }
}
export function finish(run, won) {
  run.state = won ? 'won' : 'lost';
  run.reveal = !won;
  if (won) {
    const timeBonus = run.mode.seconds ? Math.round(run.timeLeft) * 4 : 0;
    run.score += timeBonus + (run.misses === 0 ? 250 : 0);
    run.message = `Scene complete! Time bonus +${timeBonus}${run.misses === 0 ? ' · flawless +250' : ''}`;
  } else run.message = 'Time up — the unfound spots are ringed in blue.';
}
export function starsFor(run) {
  if (run.state !== 'won') return 0;
  if (run.misses === 0 && run.hintsLeft >= run.mode.hints - 1) return 3;
  if (run.misses <= 3) return 2;
  return 1;
}
export function nextScene(run) {
  if (run.mode.id === 'marathon') {
    const i = ALL_SCENES.indexOf(run.scene);
    const next = newRun('marathon', ALL_SCENES[(i + 1) % ALL_SCENES.length]);
    next.score = run.score; next.chain = run.chain + 1;
    next.timeLeft = Math.min(240, run.timeLeft + 45);
    next.message = `Scene ${next.chain + 1} — +45s banked. Keep the chain alive!`;
    return next;
  }
  const i = ALL_SCENES.indexOf(run.scene);
  return newRun(run.mode.id, ALL_SCENES[(i + 1) % ALL_SCENES.length]);
}
export const sceneForMode = (modeId, scene) => (modeId === 'daily' ? dailyScene() : scene);

// Persistent atlas: stars per scene + best score, in localStorage when allowed.
const SAVE_KEY = 'twinlight-atlas-v1';
export function loadProgress() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || { stars: {}, best: 0, played: 0 }; }
  catch { return { stars: {}, best: 0, played: 0 }; }
}
export function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}
export function recordResult(progress, run) {
  const stars = starsFor(run);
  progress.stars[run.scene.id] = Math.max(progress.stars[run.scene.id] || 0, stars);
  progress.best = Math.max(progress.best, run.score);
  progress.played++;
  saveProgress(progress);
  return stars;
}
