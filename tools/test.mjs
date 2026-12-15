// End-to-end logic tests through the real game handlers (no DOM needed:
// game.js is pure rules; painter kinds are checked against world casts).
// Run: node tools/test.mjs
import assert from 'node:assert';
import { ALL_SCENES, TOTAL_DIFFERENCES } from '../game/src/scenes.js';
import { MODES, newRun, tryMark, useHint, tickRun, nextScene, starsFor, remaining } from '../game/src/game.js';
import { PROP_KINDS } from '../game/src/painter.js';
import { viewPoint, timeFrac } from '../game/src/render.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('atlas breadth: 128 scenes, 1088 differences, 6 modes, 40+ prop kinds', () => {
  assert.equal(ALL_SCENES.length, 128);
  assert.equal(TOTAL_DIFFERENCES, 1088);
  assert.equal(MODES.length, 6);
  assert.ok(PROP_KINDS.length >= 40, `prop kinds ${PROP_KINDS.length}`);
});
check('a full scene can be won by clicking every declared spot', () => {
  const run = newRun('classic', ALL_SCENES[4]);
  for (const d of run.scene.differences) assert.equal(tryMark(run, d.x, d.y), 'found');
  assert.equal(run.state, 'won');
  assert.equal(remaining(run), 0);
  assert.ok(run.score > 900);
  assert.equal(starsFor(run), 3);
});
check('a miss costs time and breaks the combo', () => {
  const run = newRun('classic', ALL_SCENES[0]);
  const d = run.scene.differences[0];
  tryMark(run, d.x, d.y);
  const before = run.timeLeft;
  assert.equal(tryMark(run, 4, 4), 'miss');
  assert.equal(run.combo, 0);
  assert.ok(run.timeLeft < before);
});
check('combo grows on quick successive finds', () => {
  const run = newRun('blitz', ALL_SCENES[9]);
  run.elapsed = 5;
  tryMark(run, run.scene.differences[0].x, run.scene.differences[0].y);
  run.elapsed = 8;
  tryMark(run, run.scene.differences[1].x, run.scene.differences[1].y);
  assert.equal(run.combo, 2);
});
check('hint narrows quadrant then exact ring, then spends', () => {
  const run = newRun('classic', ALL_SCENES[2]);
  assert.ok(useHint(run)); assert.equal(run.hintStage, 1);
  assert.ok(run.hintTarget, 'stage 1 keeps its target');
  const hints = run.hintsLeft;
  assert.ok(useHint(run));
  assert.equal(run.hintStage, 2);
  assert.equal(run.hintsLeft, hints - 1);
  // Regression: the exact ring is drawn from hintTarget — it must still be
  // set (and unexpired) after the second press, or nothing renders.
  assert.ok(run.hintTarget, 'exact ring target survives to be drawn');
  assert.ok(run.elapsed < run.hintUntil, 'exact ring is within its display window');
  assert.ok(useHint(run)); // pressing again while shown must not re-charge
  assert.equal(run.hintsLeft, hints - 1);
  const d = run.hintTarget;
  assert.equal(tryMark(run, d.x, d.y), 'found');
  assert.equal(run.hintTarget, null, 'finding the hinted spot clears the ring');
});
check('letterboxed clicks map to the exact view point at any aspect', () => {
  // Wide window: bitmap centred with side bars. Tall window: top/bottom bars.
  for (const rect of [
    { left: 0, top: 0, width: 1600, height: 720 },
    { left: 0, top: 0, width: 1280, height: 1000 },
    { left: 10, top: 20, width: 800, height: 800 },
    { left: 0, top: 0, width: 1280, height: 720 },
  ]) {
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = rect.left + (rect.width - 1280 * scale) / 2;
    const oy = rect.top + (rect.height - 720 * scale) / 2;
    for (const [vx, vy] of [[36, 112], [640, 342], [1244, 572], [400, 300]]) {
      const p = viewPoint(ox + vx * scale, oy + vy * scale, rect);
      assert.ok(Math.abs(p.x - vx) < 1e-9 && Math.abs(p.y - vy) < 1e-9,
        `${JSON.stringify(rect)} (${vx},${vy}) -> (${p.x},${p.y})`);
    }
  }
});
check('marathon time bar clamps when banked past the nominal clock', () => {
  const run = newRun('marathon', ALL_SCENES[0]);
  run.timeLeft = 132; // banked +45s beyond the 120s mode clock
  assert.equal(timeFrac(run), 1);
  run.timeLeft = 60; assert.equal(timeFrac(run), 0.5);
  run.timeLeft = -5; assert.equal(timeFrac(run), 0);
});
check('expert ends after three misses and reveals the rest', () => {
  const run = newRun('expert', ALL_SCENES[3]);
  tryMark(run, 2, 2); tryMark(run, 2, 2); tryMark(run, 2, 2);
  assert.equal(run.state, 'lost');
  assert.equal(run.reveal, true);
});
check('clock expiry loses; zen never expires', () => {
  const blitz = newRun('blitz', ALL_SCENES[0]);
  tickRun(blitz, 91); assert.equal(blitz.state, 'lost');
  const zen = newRun('zen', ALL_SCENES[0]);
  tickRun(zen, 9999); assert.equal(zen.state, 'playing');
});
check('marathon banks +45s and chains score into the next scene', () => {
  const run = newRun('marathon', ALL_SCENES[0]);
  for (const d of run.scene.differences) tryMark(run, d.x, d.y);
  const next = nextScene(run);
  assert.equal(next.chain, 1);
  assert.ok(next.timeLeft > run.timeLeft);
  assert.ok(next.score >= run.score);
});
check('every scene is winnable in every mode', () => {
  for (const mode of MODES) for (const scene of ALL_SCENES) {
    const run = newRun(mode.id, scene);
    for (const d of scene.differences) tryMark(run, d.x, d.y);
    assert.equal(run.state, 'won', `${mode.id} ${scene.id}`);
  }
});
console.log(`ALL ${passed} TESTS PASS`);
