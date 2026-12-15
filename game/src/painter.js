// Painter: layered vector scenery. Both panels share this code; the right
// panel simply receives the mutated prop list, so every pixel that differs
// traces back to one declared difference.
import { makeRng, randRange } from './rng.js';
import { PANEL_W, PANEL_H } from './scenes.js';

const INK = 'rgba(24,20,32,0.55)';
function shape(ctx, fill, path) { ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke(); }
function circle(ctx, x, y, r, fill) { shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2)); }
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) { shape(ctx, fill, () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)); }
function rect(ctx, x, y, w, h, fill, r = 3) { shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r)); }
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) { shape(ctx, fill, () => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); }); }
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function star(ctx, x, y, r, fill, points = 5) {
  shape(ctx, fill, () => {
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / points, rad = i % 2 ? r * 0.45 : r;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  });
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function paintBackdrop(ctx, scene) {
  const { world } = scene, rng = makeRng(scene.seed + '-sky');
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, world.sky[0]); sky.addColorStop(0.55, world.sky[1]); sky.addColorStop(1, world.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Distant specks: stars, rain, bubbles or pollen, by world mood.
  for (let i = 0; i < 70; i++) {
    const x = rng() * PANEL_W, y = rng() * PANEL_H * world.horizon, r = randRange(rng, 0.8, 2.4);
    ctx.globalAlpha = randRange(rng, 0.25, 0.9);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const hy = PANEL_H * world.horizon;
  // Silhouette skyline, one grammar per backdrop kind.
  ctx.fillStyle = world.silhouette;
  const kind = world.backdrop;
  if (kind === 'alpine' || kind === 'desert' || kind === 'farm') {
    ctx.beginPath(); ctx.moveTo(0, hy);
    for (let x = 0; x <= PANEL_W; x += 56) ctx.lineTo(x + 28, hy - 46 - rng() * 84), ctx.lineTo(x + 56, hy);
    ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
    if (kind === 'alpine') { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 9; i++) tri(ctx, i * 64 + 8, hy - 78 - (i % 3) * 22, i * 64 + 28, hy - 108 - (i % 3) * 22, i * 64 + 48, hy - 78 - (i % 3) * 22, 'rgba(255,255,255,0.85)'); }
  } else if (kind === 'reef') {
    for (let i = 0; i < 12; i++) { const x = i * 50 + rng() * 20; ellipse(ctx, x, hy + 66, 34, 66 + rng() * 40, world.silhouette); }
  } else if (kind === 'garden') {
    for (let i = 0; i < 10; i++) { const x = i * 60 + 20; circle(ctx, x, hy - 26 - rng() * 30, 34 + rng() * 18, world.silhouette); rect(ctx, x - 5, hy - 30, 10, 44, world.silhouette, 2); }
  } else { // harbor, market, bookshop: rooftops and masts
    for (let x = -10; x < PANEL_W; x += 58) {
      const h = 62 + rng() * 92;
      ctx.fillRect(x, hy - h, 52, h + 4);
      tri(ctx, x - 3, hy - h, x + 26, hy - h - 24, x + 55, hy - h, world.silhouette);
      ctx.fillStyle = world.accent;
      for (let wy = hy - h + 14; wy < hy - 12; wy += 22) for (let wx = x + 9; wx < x + 42; wx += 16)
        if (rng() < 0.55) { ctx.globalAlpha = 0.85; ctx.fillRect(wx, wy, 7, 10); }
      ctx.globalAlpha = 1; ctx.fillStyle = world.silhouette;
    }
    if (kind === 'harbor') for (let i = 0; i < 5; i++) { const x = 60 + i * 112; line(ctx, x, hy - 128, x, hy + 6, world.silhouette, 4); tri(ctx, x, hy - 124, x, hy - 40, x + 34, hy - 40, 'rgba(244,241,222,0.75)'); }
  }
  // Ground / water with a soft horizon band and texture strokes.
  const gr = ctx.createLinearGradient(0, hy, 0, PANEL_H);
  gr.addColorStop(0, world.ground); gr.addColorStop(1, world.ground2);
  ctx.fillStyle = gr; ctx.fillRect(0, hy, PANEL_W, PANEL_H - hy);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = hy + 10 + rng() * (PANEL_H - hy - 18), x = rng() * PANEL_W, w = randRange(rng, 18, 64);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y); ctx.stroke();
  }
  glow(ctx, PANEL_W - 86, 74, 92, 'rgba(255,214,140,0.35)');
  circle(ctx, PANEL_W - 86, 74, 26, world.accent);
  circle(ctx, PANEL_W - 94, 66, 7, 'rgba(255,255,255,0.55)');
}

// One painter per prop kind. Local space: origin at prop centre, unit ~34px.
const PROPS = {
  lantern(c, p) { glow(c, 0, 0, 34, 'rgba(255,180,84,0.40)'); rect(c, -11, -17, 22, 34, p.color, 9); rect(c, -13, -21, 26, 6, '#5b3a29', 2); rect(c, -13, 15, 26, 6, '#5b3a29', 2); line(c, 0, -21, 0, -30, INK, 2); circle(c, 0, 0, 6, '#fff3c4'); },
  boat(c, p) { tri(c, 0, -30, 0, 2, 24, 2, '#f4f1de'); tri(c, 0, -24, 0, 2, -17, 2, p.color2); shape(c, p.color, () => { c.moveTo(-28, 6); c.lineTo(28, 6); c.lineTo(18, 20); c.lineTo(-18, 20); c.closePath(); }); line(c, 0, -32, 0, 8, '#5b3a29', 3); },
  buoy(c, p) { tri(c, 0, -24, 15, 14, -15, 14, p.color); rect(c, -15, -2, 30, 8, '#f4f1de', 2); circle(c, 0, -26, 6, p.color2); ellipse(c, 0, 19, 20, 5, 'rgba(255,255,255,0.35)'); },
  gull(c, p) { ellipse(c, 0, 2, 17, 10, '#f8fafc'); circle(c, 15, -6, 8, '#f8fafc'); tri(c, 21, -7, 32, -4, 21, -2, '#ffb454'); circle(c, 17, -8, 2, '#222'); shape(c, p.color, () => { c.moveTo(-14, 0); c.quadraticCurveTo(2, -16, 12, -2); c.quadraticCurveTo(0, 4, -14, 0); }); },
  crate(c, p) { rect(c, -19, -15, 38, 32, p.color, 3); line(c, -19, -15, 19, 17, INK, 3); line(c, 19, -15, -19, 17, INK, 3); rect(c, -19, -15, 38, 7, p.color2, 2); },
  rope(c, p) { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 4 - i * 7, 17 - i * 3, 0, Math.PI * 2); c.strokeStyle = p.color; c.lineWidth = 5; c.stroke(); } line(c, 14, 12, 26, 24, p.color, 5); },
  star(c, p) { glow(c, 0, 0, 30, 'rgba(255,217,122,0.35)'); star(c, 0, 0, 20, p.color); circle(c, 0, 0, 4, '#fff3c4'); },
  flag(c, p) { line(c, -12, -28, -12, 26, '#5b3a29', 4); shape(c, p.color, () => { c.moveTo(-12, -28); c.quadraticCurveTo(8, -34, 26, -24); c.quadraticCurveTo(8, -15, -12, -12); c.closePath(); }); circle(c, -12, -30, 4, p.color2); },
  fish(c, p) { ellipse(c, -2, 0, 22, 12, p.color); tri(c, 16, 0, 30, -13, 30, 13, p.color2); circle(c, -13, -3, 3.4, '#16202c'); shape(c, p.color2, () => { c.moveTo(-2, -11); c.quadraticCurveTo(6, -20, 12, -10); c.closePath(); }); line(c, 2, -9, 2, 9, 'rgba(255,255,255,0.5)', 3); },
  anchor(c, p) { circle(c, 0, -20, 7, 'rgba(0,0,0,0)'); c.beginPath(); c.arc(0, -20, 7, 0, Math.PI * 2); c.strokeStyle = p.color; c.lineWidth = 5; c.stroke(); line(c, 0, -13, 0, 20, p.color, 6); line(c, -14, -4, 14, -4, p.color, 5); c.beginPath(); c.arc(0, 2, 19, 0.25, Math.PI - 0.25); c.strokeStyle = p.color; c.lineWidth = 6; c.stroke(); tri(c, -20, 12, -11, 22, -24, 24, p.color); tri(c, 20, 12, 11, 22, 24, 24, p.color); },
  lamp(c, p) { glow(c, 0, -14, 36, 'rgba(255,200,110,0.42)'); line(c, 0, 26, 0, -8, '#2e2a33', 5); tri(c, -14, -10, 14, -10, 0, -26, '#2e2a33'); circle(c, 0, -8, 10, p.color); rect(c, -12, 24, 24, 5, '#2e2a33', 2); },
  shell(c, p) { shape(c, p.color, () => { c.moveTo(0, 16); c.quadraticCurveTo(-26, 2, -18, -16); c.quadraticCurveTo(0, -26, 18, -16); c.quadraticCurveTo(26, 2, 0, 16); }); for (const dx of [-12, -6, 0, 6, 12]) line(c, 0, 14, dx, -16, 'rgba(255,255,255,0.55)', 2.5); },
  flower(c, p) { line(c, 0, 26, 0, 2, '#3f7a3a', 4); ellipse(c, -9, 16, 9, 4.5, '#57a047', -0.6); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ellipse(c, Math.cos(a) * 12, -10 + Math.sin(a) * 12, 9, 6, p.color, a); } circle(c, 0, -10, 7, p.color2); },
  tree(c, p) { rect(c, -5, 2, 10, 26, '#6b4632', 3); circle(c, 0, -16, 21, p.color); circle(c, -16, -4, 14, p.color); circle(c, 16, -4, 14, p.color2); circle(c, -7, -14, 3.4, '#e4572e'); circle(c, 9, -22, 3.4, '#e4572e'); circle(c, 4, -2, 3.4, '#ffd166'); },
  butterfly(c, p) { ellipse(c, -14, -8, 14, 9, p.color, -0.6); ellipse(c, 14, -8, 14, 9, p.color, 0.6); ellipse(c, -12, 9, 11, 7, p.color2, 0.5); ellipse(c, 12, 9, 11, 7, p.color2, -0.5); ellipse(c, 0, 0, 4, 15, '#2e2a33'); line(c, 0, -14, -9, -24, '#2e2a33', 2); line(c, 0, -14, 9, -24, '#2e2a33', 2); },
  mushroom(c, p) { rect(c, -8, -2, 16, 22, '#f4ead8', 5); shape(c, p.color, () => { c.moveTo(-24, 0); c.quadraticCurveTo(0, -34, 24, 0); c.closePath(); }); circle(c, -10, -13, 4.5, '#fff'); circle(c, 8, -19, 5.5, '#fff'); circle(c, 13, -6, 3.5, '#fff'); },
  bee(c, p) { ellipse(c, 0, 2, 18, 13, '#ffd166'); rect(c, -8, -10, 7, 24, '#2e2a33', 3); rect(c, 4, -10, 7, 24, '#2e2a33', 3); ellipse(c, -4, -15, 11, 6, 'rgba(255,255,255,0.75)', -0.5); ellipse(c, 9, -15, 11, 6, 'rgba(255,255,255,0.75)', 0.5); circle(c, -15, -2, 2.6, '#222'); },
  leaf(c, p) { shape(c, p.color, () => { c.moveTo(0, -26); c.quadraticCurveTo(24, -8, 12, 16); c.quadraticCurveTo(0, 26, -12, 16); c.quadraticCurveTo(-24, -8, 0, -26); }); line(c, 0, -22, 0, 24, 'rgba(255,255,255,0.55)', 3); },
  pot(c, p) { shape(c, p.color, () => { c.moveTo(-18, -6); c.lineTo(18, -6); c.lineTo(13, 22); c.lineTo(-13, 22); c.closePath(); }); rect(c, -20, -13, 40, 9, p.color2, 3); for (let i = -1; i <= 1; i++) { line(c, i * 8, -13, i * 13, -27, '#3f7a3a', 3.5); circle(c, i * 13, -29, 6, p.color2); } },
  bird(c, p) { ellipse(c, 0, 4, 17, 12, p.color); circle(c, 14, -7, 9, p.color); tri(c, 21, -8, 32, -5, 21, -2, '#ffb454'); circle(c, 16, -9, 2.4, '#16202c'); shape(c, p.color2, () => { c.moveTo(-8, -2); c.quadraticCurveTo(4, -14, 10, 2); c.quadraticCurveTo(0, 9, -8, -2); }); line(c, -3, 15, -3, 25, '#8a5a3b', 2.5); line(c, 5, 15, 5, 25, '#8a5a3b', 2.5); },
  sun(c, p) { glow(c, 0, 0, 40, 'rgba(255,209,102,0.45)'); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(c, Math.cos(a) * 22, Math.sin(a) * 22, Math.cos(a) * 31, Math.sin(a) * 31, p.color, 5); } circle(c, 0, 0, 19, p.color); circle(c, -6, -3, 2.4, '#7a4a21'); circle(c, 6, -3, 2.4, '#7a4a21'); c.beginPath(); c.arc(0, 2, 8, 0.2, Math.PI - 0.2); c.strokeStyle = '#7a4a21'; c.lineWidth = 2.5; c.stroke(); },
  cloud(c, p) { circle(c, -14, 4, 13, '#ffffff'); circle(c, 2, -4, 17, '#ffffff'); circle(c, 17, 5, 12, '#ffffff'); rect(c, -24, 2, 50, 13, '#ffffff', 6); circle(c, 4, 2, 4, p.color); },
  snail(c, p) { ellipse(c, 4, 14, 24, 9, p.color2); circle(c, -8, -2, 17, p.color); c.beginPath(); c.arc(-8, -2, 10, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3.5; c.stroke(); c.beginPath(); c.arc(-8, -2, 4.5, 0, Math.PI * 2); c.stroke(); line(c, 22, 6, 27, -10, p.color2, 3); circle(c, 27, -12, 4, p.color2); },
  kite(c, p) { shape(c, p.color, () => { c.moveTo(0, -28); c.lineTo(19, -4); c.lineTo(0, 22); c.lineTo(-19, -4); c.closePath(); }); line(c, 0, -28, 0, 22, 'rgba(255,255,255,0.6)', 2.5); line(c, -19, -4, 19, -4, 'rgba(255,255,255,0.6)', 2.5); c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(14, 34, 4, 44); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); tri(c, 8, 30, 16, 34, 7, 38, p.color2); },
  gear(c, p) { for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * Math.PI * 2); rect(c, -5, -27, 10, 12, p.color, 2); c.restore(); } circle(c, 0, 0, 19, p.color); circle(c, 0, 0, 8, p.color2); },
  clock(c, p) { circle(c, 0, 0, 23, '#f4ead8'); c.beginPath(); c.arc(0, 0, 23, 0, Math.PI * 2); c.strokeStyle = p.color; c.lineWidth = 6; c.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; circle(c, Math.cos(a) * 17, Math.sin(a) * 17, 1.8, '#5b4a35'); } line(c, 0, 0, 0, -13, '#2e2a33', 3.5); line(c, 0, 0, 10, 5, '#2e2a33', 3.5); circle(c, 0, 0, 3, p.color2); },
  stall(c, p) { rect(c, -24, 0, 48, 24, '#8a5a3b', 3); for (let i = 0; i < 5; i++) tri(c, -27 + i * 11, -12, -21 + i * 11, -26, -15 + i * 11, -12, i % 2 ? '#f4f1de' : p.color); line(c, -24, -12, -24, 24, '#5b3a29', 4); line(c, 24, -12, 24, 24, '#5b3a29', 4); circle(c, -12, -2, 6, p.color2); circle(c, 0, -4, 6, '#e4572e'); circle(c, 12, -2, 6, '#ffd166'); },
  key(c, p) { c.beginPath(); c.arc(-12, -8, 12, 0, Math.PI * 2); c.strokeStyle = p.color; c.lineWidth = 7; c.stroke(); line(c, -4, 0, 22, 20, p.color, 7); line(c, 14, 13, 20, 6, p.color, 6); line(c, 21, 19, 27, 12, p.color, 6); },
  bottle(c, p) { rect(c, -6, -28, 12, 12, p.color2, 3); shape(c, p.color, () => { c.moveTo(-6, -16); c.quadraticCurveTo(-17, -6, -17, 8); c.lineTo(-17, 20); c.quadraticCurveTo(-17, 26, -10, 26); c.lineTo(10, 26); c.quadraticCurveTo(17, 26, 17, 20); c.lineTo(17, 8); c.quadraticCurveTo(17, -6, 6, -16); c.closePath(); }); rect(c, -11, 2, 22, 14, '#f4ead8', 2); star(c, 0, 9, 6, p.color2); },
  hat(c, p) { shape(c, p.color, () => { c.moveTo(-16, 8); c.quadraticCurveTo(-14, -20, 0, -22); c.quadraticCurveTo(14, -20, 16, 8); c.closePath(); }); ellipse(c, 0, 11, 27, 7, p.color); rect(c, -16, 0, 32, 8, p.color2, 3); },
  coin(c, p) { circle(c, 0, 0, 20, p.color); c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.strokeStyle = 'rgba(122,74,33,0.65)'; c.lineWidth = 3; c.stroke(); star(c, 0, 0, 10, '#fff3c4'); },
  bell(c, p) { shape(c, p.color, () => { c.moveTo(-17, 14); c.quadraticCurveTo(-15, -14, 0, -18); c.quadraticCurveTo(15, -14, 17, 14); c.closePath(); }); rect(c, -20, 12, 40, 7, p.color2, 3); circle(c, 0, 24, 6, p.color2); circle(c, 0, -21, 5, p.color2); },
  wheel(c, p) { c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.strokeStyle = p.color; c.lineWidth = 6; c.stroke(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; line(c, 0, 0, Math.cos(a) * 20, Math.sin(a) * 20, p.color2, 4); } circle(c, 0, 0, 6, p.color2); },
  coral(c, p) { for (const [dx, h, lean] of [[-14, 30, -8], [0, 42, 0], [14, 34, 9]]) { line(c, dx, 24, dx + lean, 24 - h, p.color, 9); circle(c, dx + lean, 22 - h, 7, p.color2); line(c, dx + lean / 2, 24 - h / 2, dx + lean + 10, 14 - h / 2, p.color, 6); } ellipse(c, 0, 25, 24, 6, 'rgba(0,0,0,0.18)'); },
  starfish(c, p) { star(c, 0, 0, 24, p.color, 5); for (const [x, y] of [[0, -12], [-11, 4], [11, 4], [-5, 12], [6, 12], [0, 0]]) circle(c, x, y, 2.6, '#fff3e0'); },
  bubble(c, p) { c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fillStyle = 'rgba(180,230,255,0.28)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(-6, -7, 7, Math.PI * 0.9, Math.PI * 1.6); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); circle(c, 16, 14, 7, 'rgba(180,230,255,0.35)'); },
  turtle(c, p) { ellipse(c, -2, 2, 24, 16, p.color); ellipse(c, -2, 0, 16, 11, p.color2); line(c, -16, 0, 12, 0, INK, 2.5); line(c, -2, -11, -2, 11, INK, 2.5); circle(c, 25, -4, 8, '#7fb069'); circle(c, 27, -6, 2, '#16202c'); ellipse(c, -18, 16, 9, 5, '#7fb069', 0.6); ellipse(c, 12, 16, 9, 5, '#7fb069', -0.6); },
  seaweed(c, p) { for (const dx of [-13, 0, 13]) { c.beginPath(); c.moveTo(dx, 26); c.bezierCurveTo(dx - 10, 8, dx + 10, -6, dx, -26); c.strokeStyle = p.color; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); } circle(c, 0, -28, 5, p.color2); },
  pearl(c, p) { shape(c, p.color2, () => { c.moveTo(-24, 8); c.quadraticCurveTo(0, -26, 24, 8); c.quadraticCurveTo(0, 18, -24, 8); }); shape(c, p.color, () => { c.moveTo(-24, 10); c.quadraticCurveTo(0, 30, 24, 10); c.quadraticCurveTo(0, 20, -24, 10); }); glow(c, 0, 2, 22, 'rgba(255,240,220,0.5)'); circle(c, 0, 2, 10, '#fff8ec'); circle(c, -3, -2, 3, '#ffffff'); },
  crab(c, p) { ellipse(c, 0, 6, 19, 13, p.color); circle(c, -24, -12, 11, p.color); circle(c, 24, -12, 11, p.color); tri(c, -24, -12, -34, -22, -16, -20, '#f4ead8'); tri(c, 24, -12, 34, -22, 16, -20, '#f4ead8'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, s * 16, 10 + i * 4, s * 30, 18 + i * 5, p.color, 4); line(c, -6, -5, -7, -15, p.color, 3); line(c, 6, -5, 7, -15, p.color, 3); circle(c, -7, -17, 4, '#fff'); circle(c, 7, -17, 4, '#fff'); },
  jelly(c, p) { glow(c, 0, -6, 34, 'rgba(199,125,255,0.35)'); shape(c, p.color, () => { c.moveTo(-20, 2); c.quadraticCurveTo(-18, -26, 0, -26); c.quadraticCurveTo(18, -26, 20, 2); c.quadraticCurveTo(10, -4, 0, 2); c.quadraticCurveTo(-10, -4, -20, 2); }); for (const dx of [-13, -5, 4, 13]) { c.beginPath(); c.moveTo(dx, 2); c.bezierCurveTo(dx - 6, 12, dx + 6, 18, dx, 28); c.strokeStyle = p.color2; c.lineWidth = 4; c.stroke(); } circle(c, -7, -13, 3, 'rgba(255,255,255,0.8)'); },
  house(c, p) { rect(c, -20, -2, 40, 28, '#f4ead8', 2); tri(c, -26, -2, 0, -28, 26, -2, p.color); rect(c, 10, -24, 8, 14, '#8a5a3b', 1); rect(c, -6, 8, 12, 18, '#6b4632', 2); rect(c, -17, 4, 9, 9, '#ffd97a', 1); rect(c, 9, 4, 9, 9, '#ffd97a', 1); circle(c, 0, -14, 5, p.color2); },
  pine(c, p) { rect(c, -4, 12, 8, 15, '#6b4632', 2); tri(c, -21, 14, 0, -8, 21, 14, p.color); tri(c, -16, 0, 0, -22, 16, 0, p.color); tri(c, -11, -13, 0, -32, 11, -13, p.color2); circle(c, -8, 4, 3, '#e4572e'); circle(c, 8, -6, 3, '#ffd166'); },
  snowman(c, p) { circle(c, 0, 14, 17, '#ffffff'); circle(c, 0, -10, 12, '#ffffff'); tri(c, 3, -11, 17, -8, 3, -6, '#f28c28'); circle(c, -4, -14, 2, '#222'); circle(c, 4, -14, 2, '#222'); rect(c, -11, -27, 22, 6, p.color, 2); rect(c, -7, -38, 14, 12, p.color, 2); line(c, -14, 8, -28, -4, '#6b4632', 3.5); line(c, 14, 8, 28, -6, '#6b4632', 3.5); circle(c, 0, 8, 2.6, '#33506e'); circle(c, 0, 17, 2.6, '#33506e'); },
  sled(c, p) { rect(c, -24, 2, 48, 7, p.color, 3); for (const dx of [-16, -5, 6, 17]) rect(c, dx, -8, 6, 11, p.color2, 2); c.beginPath(); c.moveTo(-27, 18); c.lineTo(24, 18); c.quadraticCurveTo(34, 18, 32, 8); c.strokeStyle = '#8a5a3b'; c.lineWidth = 5; c.stroke(); line(c, -16, 9, -16, 18, '#8a5a3b', 4); line(c, 16, 9, 16, 18, '#8a5a3b', 4); },
  mug(c, p) { rect(c, -15, -13, 30, 32, p.color, 5); c.beginPath(); c.arc(19, 2, 10, -1.2, 1.2); c.strokeStyle = p.color; c.lineWidth = 6; c.stroke(); ellipse(c, 0, -13, 15, 5, '#6b4632'); star(c, 0, 4, 8, p.color2); c.beginPath(); c.moveTo(-6, -22); c.quadraticCurveTo(-10, -30, -5, -36); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; c.stroke(); },
  moon(c, p) { glow(c, 0, 0, 38, 'rgba(255,217,122,0.35)'); shape(c, p.color, () => { c.arc(0, 0, 22, Math.PI * 0.35, Math.PI * 1.65); c.quadraticCurveTo(12, 0, Math.cos(Math.PI * 0.35) * 22, Math.sin(Math.PI * 0.35) * 22); }); star(c, 18, -14, 7, p.color2); },
  telescope(c, p) { c.save(); c.rotate(-0.6); rect(c, -28, -8, 52, 15, p.color, 6); rect(c, 18, -10, 12, 19, p.color2, 4); rect(c, -34, -6, 8, 11, '#2e2a33', 3); c.restore(); line(c, -2, 6, -16, 28, '#5b3a29', 5); line(c, 4, 6, 16, 28, '#5b3a29', 5); line(c, 1, 8, 1, 28, '#5b3a29', 4); },
  cactus(c, p) { rect(c, -8, -28, 16, 54, p.color, 8); rect(c, -24, -14, 10, 22, p.color, 5); rect(c, -24, 2, 18, 9, p.color, 4); rect(c, 14, -20, 10, 24, p.color, 5); rect(c, 6, -4, 18, 9, p.color, 4); circle(c, 0, -31, 7, p.color2); for (const y of [-18, -4, 10]) { circle(c, -3, y, 1.8, 'rgba(255,255,255,0.8)'); circle(c, 4, y + 6, 1.8, 'rgba(255,255,255,0.8)'); } },
  dome(c, p) { shape(c, p.color, () => { c.moveTo(-26, 8); c.quadraticCurveTo(-24, -24, 0, -26); c.quadraticCurveTo(24, -24, 26, 8); c.closePath(); }); rect(c, -28, 8, 56, 18, '#e8dcc8', 2); rect(c, 2, -27, 9, 24, '#2e2a33', 3); rect(c, -7, 12, 14, 14, '#6b4632', 2); circle(c, -17, 15, 4, '#ffd97a'); circle(c, 17, 15, 4, '#ffd97a'); },
  rock(c, p) { shape(c, p.color, () => { c.moveTo(-26, 18); c.lineTo(-16, -8); c.lineTo(2, -20); c.lineTo(20, -6); c.lineTo(26, 18); c.closePath(); }); line(c, -16, -8, 2, 18, 'rgba(255,255,255,0.4)', 3); line(c, 2, -20, 6, 18, 'rgba(0,0,0,0.2)', 3); },
  comet(c, p) { glow(c, 10, -10, 26, 'rgba(122,208,201,0.45)'); circle(c, 12, -12, 10, p.color); for (let i = 0; i < 3; i++) line(c, 6 - i * 3, -6 + i * 5, -26, 16 + i * 6, p.color2, 4 - i); star(c, -18, -18, 6, '#fff3c4'); },
  owl(c, p) { ellipse(c, 0, 2, 17, 21, p.color); ellipse(c, 0, 9, 11, 13, '#f4ead8'); circle(c, -7, -8, 7, '#fff'); circle(c, 7, -8, 7, '#fff'); circle(c, -7, -8, 3.2, '#16202c'); circle(c, 7, -8, 3.2, '#16202c'); tri(c, -3, -2, 3, -2, 0, 3, '#ffb454'); tri(c, -15, -18, -7, -24, -5, -15, p.color); tri(c, 15, -18, 7, -24, 5, -15, p.color); },
  book(c, p) { rect(c, -17, -24, 34, 48, p.color, 3); rect(c, -17, -24, 8, 48, p.color2, 3); rect(c, -4, -15, 15, 4, 'rgba(255,255,255,0.8)', 2); rect(c, -4, -6, 12, 4, 'rgba(255,255,255,0.6)', 2); star(c, 3, 12, 8, '#ffd97a'); },
  umbrella(c, p) { shape(c, p.color, () => { c.moveTo(-28, 2); c.quadraticCurveTo(0, -34, 28, 2); c.quadraticCurveTo(19, -6, 9, 2); c.quadraticCurveTo(0, -6, -9, 2); c.quadraticCurveTo(-19, -6, -28, 2); }); line(c, 0, -24, 0, 20, '#2e2a33', 4); c.beginPath(); c.arc(6, 20, 6, Math.PI, 0, true); c.strokeStyle = '#2e2a33'; c.lineWidth = 4; c.stroke(); circle(c, 0, -27, 4, p.color2); },
  cup(c, p) { shape(c, p.color, () => { c.moveTo(-17, -12); c.lineTo(17, -12); c.lineTo(12, 20); c.quadraticCurveTo(0, 25, -12, 20); c.closePath(); }); ellipse(c, 0, -12, 17, 5, '#6b4632'); rect(c, -13, -2, 26, 8, p.color2, 3); },
  cat(c, p) { ellipse(c, 0, 10, 17, 14, p.color); circle(c, 0, -10, 13, p.color); tri(c, -12, -18, -13, -30, -3, -21, p.color); tri(c, 12, -18, 13, -30, 3, -21, p.color); circle(c, -5, -11, 2.4, '#16202c'); circle(c, 5, -11, 2.4, '#16202c'); tri(c, -2, -6, 2, -6, 0, -3, '#ff8fa3'); c.beginPath(); c.moveTo(15, 16); c.quadraticCurveTo(30, 12, 27, -4); c.strokeStyle = p.color; c.lineWidth = 6; c.stroke(); },
  window(c, p) { rect(c, -19, -26, 38, 52, '#5b4632', 3); rect(c, -14, -21, 28, 42, p.color, 2); line(c, 0, -21, 0, 21, '#5b4632', 4); line(c, -14, 0, 14, 0, '#5b4632', 4); tri(c, -14, -21, -14, 2, -4, -21, p.color2); tri(c, 14, -21, 14, 2, 4, -21, p.color2); },
  sign(c, p) { line(c, 0, -6, 0, 28, '#5b3a29', 5); rect(c, -26, -26, 52, 22, p.color, 4); star(c, -15, -15, 7, '#fff3c4'); rect(c, -4, -19, 22, 4, 'rgba(255,255,255,0.85)', 2); rect(c, -4, -12, 16, 4, 'rgba(255,255,255,0.6)', 2); },
  plant(c, p) { rect(c, -14, 8, 28, 18, p.color2, 3); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(i * 9, -8, i * 12, -22 + Math.abs(i) * 5); c.strokeStyle = p.color; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(); } },
  barn(c, p) { rect(c, -25, -4, 50, 30, p.color, 2); shape(c, '#7a3b2e', () => { c.moveTo(-29, -4); c.lineTo(-14, -22); c.lineTo(14, -22); c.lineTo(29, -4); c.closePath(); }); rect(c, -10, 4, 20, 22, '#f4ead8', 2); line(c, -10, 4, 10, 26, INK, 3); line(c, 10, 4, -10, 26, INK, 3); rect(c, -6, -18, 12, 10, '#ffd97a', 1); },
  cow(c, p) { ellipse(c, -2, 2, 24, 15, '#f8f4ec'); ellipse(c, -10, -2, 10, 8, p.color); ellipse(c, 8, 8, 8, 6, p.color); circle(c, 24, -6, 11, '#f8f4ec'); ellipse(c, 27, 0, 8, 6, '#f2b8c6'); circle(c, 22, -9, 2.2, '#16202c'); tri(c, 16, -15, 12, -23, 21, -19, '#e8dcc8'); tri(c, 30, -15, 34, -23, 26, -19, '#e8dcc8'); for (const dx of [-16, -6, 8, 16]) rect(c, dx, 13, 6, 14, '#e8e0d0', 2); },
  hay(c, p) { ellipse(c, 0, 8, 26, 18, p.color); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-14 + i * 6, 10, 9, Math.PI, 0); c.strokeStyle = 'rgba(122,74,33,0.55)'; c.lineWidth = 2.5; c.stroke(); } line(c, 14, -16, 24, 8, '#8a5a3b', 4); line(c, 24, 8, 18, 2, '#c0c8d0', 3); line(c, 24, 8, 29, 1, '#c0c8d0', 3); },
  fence(c, p) { for (const dx of [-22, -8, 7, 21]) { rect(c, dx - 4, -18, 8, 42, p.color, 2); tri(c, dx - 4, -18, dx, -26, dx + 4, -18, p.color); } rect(c, -28, -8, 56, 6, p.color2, 2); rect(c, -28, 8, 56, 6, p.color2, 2); },
  bucket(c, p) { shape(c, p.color, () => { c.moveTo(-18, -10); c.lineTo(18, -10); c.lineTo(13, 24); c.lineTo(-13, 24); c.closePath(); }); c.beginPath(); c.arc(0, -10, 18, Math.PI, 0); c.strokeStyle = '#9aa5b1'; c.lineWidth = 4; c.stroke(); ellipse(c, 0, -10, 18, 5, '#cfe8f5'); },
};
export const PROP_KINDS = Object.keys(PROPS);

export function paintProp(ctx, prop) {
  const draw = PROPS[prop.kind] || PROPS.star;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(prop.rot || 0);
  ctx.scale(prop.s * (prop.flip || 1), prop.s);
  // Soft contact shadow grounds every prop in the scene.
  ctx.fillStyle = 'rgba(10,12,24,0.20)';
  ctx.beginPath(); ctx.ellipse(2, 27, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  draw(ctx, prop);
  ctx.restore();
}

export function paintScene(ctx, scene, side) {
  paintBackdrop(ctx, scene);
  const props = (side === 'right' ? scene.rightProps : scene.props).slice().sort((a, b) => a.y - b.y);
  for (const prop of props) paintProp(ctx, prop);
  // Vignette for a printed-picture feel.
  const v = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.86);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,22,0.28)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
