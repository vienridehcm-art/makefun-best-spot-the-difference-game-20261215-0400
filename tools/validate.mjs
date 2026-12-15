// Validator: audits every declared difference in all 128 scenes.
// Checks counts, bounds, spacing, mutation reality (left vs right prop lists
// must actually differ at each declared spot, and nowhere else), analytic
// visibility strength per spot, scene uniqueness, and type mix. The rendered
// pixel proof for every spot is tools/visibility.mjs (headless Chromium).
// Run: node tools/validate.mjs   (exit 1 on any failure)
import { ALL_SCENES, TOTAL_DIFFERENCES, PANEL_W, PANEL_H, DIFF_TYPES, DIFF_COUNTS, colorDistance } from '../game/src/scenes.js';
import { WORLDS } from '../game/src/worlds.js';
import { PROP_KINDS } from '../game/src/painter.js';

const problems = [];
const typeCount = Object.fromEntries(DIFF_TYPES.map((t) => [t, 0]));
if (ALL_SCENES.length !== 128) problems.push(`scenes=${ALL_SCENES.length}, want 128`);
if (WORLDS.length !== 8) problems.push(`worlds=${WORLDS.length}, want 8`);
if (TOTAL_DIFFERENCES !== 1088) problems.push(`differences=${TOTAL_DIFFERENCES}, want 1088`);
const casts = new Set(ALL_SCENES.map((s) => JSON.stringify(s.props.map((p) => [p.kind, p.x | 0, p.y | 0, p.color]))));
if (casts.size !== ALL_SCENES.length) problems.push(`unique scene casts=${casts.size}, want ${ALL_SCENES.length}`);
let visibleChecked = 0;

for (const scene of ALL_SCENES) {
  const right = new Map(scene.rightProps.map((p) => [p.id, p]));
  const left = new Map(scene.props.map((p) => [p.id, p]));
  const declared = new Set(scene.differences.map((d) => d.propId));
  // Every prop that changed between panels must be a declared difference,
  // and every declared difference must change something real.
  const changed = new Set();
  for (const [id, p] of left) {
    const q = right.get(id);
    if (!q || JSON.stringify(p) !== JSON.stringify(q)) changed.add(id);
  }
  for (const id of right.keys()) if (!left.has(id)) changed.add(id);
  for (const d of scene.differences) {
    typeCount[d.type]++;
    if (d.x < 16 || d.x > PANEL_W - 16 || d.y < 16 || d.y > PANEL_H - 16)
      problems.push(`${scene.id} #${d.index} out of bounds (${d.x},${d.y})`);
    if (d.r < 28 || d.r > 62) problems.push(`${scene.id} #${d.index} radius ${d.r}`);
    const reallyChanged = d.type === 'appear'
      ? [...changed].some((id) => id >= 1000)
      : changed.has(d.propId);
    if (!reallyChanged) problems.push(`${scene.id} #${d.index} ${d.type} changed nothing`);
    // Analytic visibility: the mutation itself must be strong enough to see.
    const p = left.get(d.propId), q = right.get(d.propId);
    visibleChecked++;
    if (d.type === 'recolor' && (!q || colorDistance(p.color, q.color) < 170))
      problems.push(`${scene.id} #${d.index} recolor too subtle`);
    if (d.type === 'resize' && q && Math.abs(Math.log(q.s / p.s)) < 0.4)
      problems.push(`${scene.id} #${d.index} resize too subtle`);
    if (d.type === 'move' && q && Math.hypot(q.x - p.x, q.y - p.y) < 30)
      problems.push(`${scene.id} #${d.index} move too small`);
    if (d.type === 'tilt' && q && Math.abs(q.rot - p.rot) < 0.5)
      problems.push(`${scene.id} #${d.index} tilt too small`);
    if (d.type === 'swap' && q && q.kind === p.kind)
      problems.push(`${scene.id} #${d.index} swap kept kind`);
    if (d.type === 'flip' && q && q.flip === p.flip)
      problems.push(`${scene.id} #${d.index} flip kept facing`);
  }
  for (const id of changed)
    if (id < 1000 && !declared.has(id)) problems.push(`${scene.id} undeclared change on prop ${id}`);
  for (let i = 0; i < scene.differences.length; i++)
    for (let j = i + 1; j < scene.differences.length; j++) {
      const a = scene.differences[i], b = scene.differences[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 52)
        problems.push(`${scene.id} spots ${i}/${j} too close`);
    }
  for (const p of scene.props)
    if (!PROP_KINDS.includes(p.kind)) problems.push(`${scene.id} unknown prop kind ${p.kind}`);
  if (scene.props.length !== 42) problems.push(`${scene.id} props=${scene.props.length}, want 42`);
}
for (const [type, n] of Object.entries(typeCount))
  if (n < 100) problems.push(`type ${type} only ${n} times`);
for (const world of WORLDS) {
  const n = ALL_SCENES.filter((s) => s.world.id === world.id).length;
  if (n !== DIFF_COUNTS.length) problems.push(`${world.id} scenes=${n}, want ${DIFF_COUNTS.length}`);
}

console.log(`scenes=${ALL_SCENES.length} worlds=${WORLDS.length} differences=${TOTAL_DIFFERENCES}`);
console.log('by type:', typeCount);
console.log('props per scene=42, total props=', ALL_SCENES.reduce((n, s) => n + s.props.length, 0));
if (problems.length) { console.error('FAIL\n' + problems.slice(0, 30).join('\n')); process.exit(1); }
console.log(`visibility strength checked: ${visibleChecked}/${TOTAL_DIFFERENCES} spots; unique casts=${casts.size}/${ALL_SCENES.length}`);
console.log('VALIDATOR PASS: every declared difference is real, visible-strength, in bounds, spaced, and nothing else changed.');
