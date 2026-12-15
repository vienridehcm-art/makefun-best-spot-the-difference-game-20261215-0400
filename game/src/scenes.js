// Scene factory: 128 procedural scenes (8 worlds x 16), each a seeded cast of
// props plus a declared list of differences. The right panel is the left panel
// with exactly those mutations applied, so the validator can audit every spot.
import { makeRng, pick, randRange, shuffled } from './rng.js';
import { WORLDS, SCENE_NAMES } from './worlds.js';

export const PANEL_W = 560;
export const PANEL_H = 460;
export const DIFF_TYPES = ['vanish', 'appear', 'recolor', 'resize', 'move', 'tilt', 'swap', 'flip'];
const DIFF_LABEL = {
  vanish: 'something vanished', appear: 'something appeared', recolor: 'a colour changed',
  resize: 'a size changed', move: 'something moved', tilt: 'something tilted',
  swap: 'something swapped', flip: 'something flipped',
};
// 5,5,6,6,...,12,12 = 136 per world, 1088 declared differences across the atlas.
export const DIFF_COUNTS = [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12];
export const SCENES_PER_WORLD = DIFF_COUNTS.length;

function castProps(rng, world) {
  const props = [];
  const cols = 7, rows = 6;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const depth = row / (rows - 1); // 0 far, 1 near
      props.push({
        id: props.length,
        kind: pick(rng, world.props),
        x: 44 + col * ((PANEL_W - 88) / (cols - 1)) + randRange(rng, -16, 16),
        y: 58 + row * ((PANEL_H - 110) / (rows - 1)) + randRange(rng, -10, 10),
        s: randRange(rng, 0.62, 0.95) * (0.72 + depth * 0.55),
        rot: randRange(rng, -0.07, 0.07),
        flip: rng() < 0.5 ? 1 : -1,
        color: pick(rng, world.colors),
        color2: pick(rng, world.colors),
        variant: Math.floor(rng() * 3),
      });
    }
  }
  return props;
}

export const colorDistance = (a, b) => [1, 3, 5]
  .reduce((sum, i) => sum + Math.abs(parseInt(a.substr(i, 2), 16) - parseInt(b.substr(i, 2), 16)), 0);

function mutate(rng, world, prop, type) {
  const m = { ...prop };
  if (type === 'vanish') return null;
  if (type === 'recolor') {
    // Only a strongly different colour: a near shade would be a difference
    // nobody can see (the pixel audit caught exactly that). ΔRGB >= 170.
    const others = world.colors.filter((c) => colorDistance(c, prop.color) >= 170);
    if (!others.length) { m.s = prop.s * 1.55; return m; }
    m.color = pick(rng, others);
  } else if (type === 'resize') m.s = prop.s * (rng() < 0.5 ? 0.58 : 1.55);
  else if (type === 'move') {
    const dir = prop.x < 90 ? 1 : prop.x > PANEL_W - 90 ? -1 : (rng() < 0.5 ? -1 : 1);
    m.x += dir * 34; m.y += randRange(rng, -14, 14);
  }
  else if (type === 'tilt') m.rot = prop.rot + (rng() < 0.5 ? -0.55 : 0.55);
  else if (type === 'swap') m.kind = pick(rng, world.props.filter((k) => k !== prop.kind));
  else if (type === 'flip') m.flip = -prop.flip;
  return m;
}

export function buildScene(worldIndex, sceneIndex) {
  const world = WORLDS[worldIndex];
  const seed = `twinlight-${world.id}-${sceneIndex + 1}`;
  const rng = makeRng(seed);
  const props = castProps(rng, world);
  const count = DIFF_COUNTS[sceneIndex];
  // Targets spread across the panel: shuffled, then greedily kept apart.
  const order = shuffled(rng, props.slice());
  const targets = [];
  for (const p of order) {
    if (targets.length >= count) break;
    if (targets.every((t) => Math.hypot(t.x - p.x, t.y - p.y) > 96)) targets.push(p);
  }
  for (const p of order) { if (targets.length >= count) break; if (!targets.includes(p)) targets.push(p); }
  const types = shuffled(rng, DIFF_TYPES.concat(DIFF_TYPES)).slice(0, count);
  const rightById = new Map(props.map((p) => [p.id, { ...p }]));
  // A flip of a symmetric prop or a recolour of a barely-tinted prop would be
  // invisible; those spots become a tilt / resize instead, so every declared
  // difference is one a player can actually see (pixel-diff audited).
  const SYMMETRIC = new Set(['crab', 'gear', 'clock', 'coin', 'wheel', 'star', 'sun', 'mushroom',
    'lantern', 'lamp', 'bell', 'house', 'pine', 'snowman', 'dome', 'barn', 'fence', 'bucket',
    'hat', 'umbrella', 'shell', 'starfish', 'bubble', 'pearl', 'seaweed', 'anchor', 'buoy',
    'crate', 'rope', 'pot', 'plant', 'window', 'sign', 'stall', 'flower', 'butterfly', 'jelly',
    'owl', 'cat', 'cloud', 'coral', 'book', 'mug', 'cup', 'bottle', 'leaf']);
  const ROUND = new Set(['bubble', 'pearl', 'coin']); // tilting a disc shows nothing
  const MINOR_COLOUR = new Set(['cloud', 'bubble', 'bee', 'gull', 'clock']);
  const differences = targets.map((origP, i) => {
    let p = origP;
    let type = types[i];
    if (type === 'flip' && SYMMETRIC.has(p.kind)) {
      // Retarget the flip at a nearby asymmetric prop instead of wasting it.
      const spare = props.find((q) => !targets.includes(q) && !SYMMETRIC.has(q.kind)
        && targets.every((t) => t === p || Math.hypot(t.x - q.x, t.y - q.y) > 80));
      if (spare) { targets[i] = spare; p = spare; } else type = 'tilt';
    }
    if (type === 'recolor' && MINOR_COLOUR.has(p.kind)) type = 'resize';
    if (type === 'tilt' && ROUND.has(p.kind)) type = 'resize';
    let spot = { x: p.x, y: p.y };
    if (type === 'appear') {
      // A brand-new prop appears in a gap on the right panel only.
      const extra = {
        id: 1000 + i, kind: pick(rng, world.props),
        x: Math.min(PANEL_W - 40, Math.max(40, p.x + 38)), y: p.y + 6,
        s: p.s, rot: 0, flip: 1, color: pick(rng, world.colors),
        color2: pick(rng, world.colors), variant: Math.floor(rng() * 3),
      };
      rightById.set(extra.id, extra);
      spot = { x: extra.x, y: extra.y };
    } else {
      const m = mutate(rng, world, p, type);
      if (m === null) rightById.delete(p.id); else rightById.set(p.id, m);
      if (type === 'move') spot = { x: (p.x + m.x) / 2, y: (p.y + m.y) / 2 };
    }
    return {
      index: i, type, label: DIFF_LABEL[type], propId: p.id,
      x: Math.round(spot.x), y: Math.round(spot.y),
      r: Math.round(30 + p.s * 16),
    };
  });
  return {
    id: `${world.id}-${sceneIndex + 1}`, worldIndex, sceneIndex, world,
    name: `${world.name} · ${SCENE_NAMES[sceneIndex]}`,
    seed, props, rightProps: [...rightById.values()], differences,
    difficulty: sceneIndex + 1,
  };
}

export const ALL_SCENES = WORLDS.flatMap((_, w) => DIFF_COUNTS.map((_, s) => buildScene(w, s)));
export const TOTAL_DIFFERENCES = ALL_SCENES.reduce((n, s) => n + s.differences.length, 0);
export function dailyScene(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ALL_SCENES[h % ALL_SCENES.length];
}
