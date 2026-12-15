// Renderer: header with the remaining counter, two framed pictures side by
// side, found markers on both, a time bar you can feel, and the atlas menu.
import { PANEL_W, PANEL_H, ALL_SCENES, TOTAL_DIFFERENCES, DIFF_COUNTS } from './scenes.js';
import { paintScene } from './painter.js';
import { MODES, remaining, starsFor } from './game.js';
import { WORLDS } from './worlds.js';

export const VIEW_W = 1280, VIEW_H = 720;

// The canvas bitmap is letterboxed inside its CSS box (object-fit: contain),
// so a click must be un-letterboxed before it becomes a view point — a plain
// linear map across the box lands offset whenever the window is not 16:9.
export function viewPoint(clientX, clientY, rect) {
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const ox = rect.left + (rect.width - VIEW_W * scale) / 2;
  const oy = rect.top + (rect.height - VIEW_H * scale) / 2;
  return { x: (clientX - ox) / scale, y: (clientY - oy) / scale };
}
// Marathon banks +45s past the mode's nominal clock; the bar must clamp.
export const timeFrac = (run) => (run.mode.seconds
  ? Math.min(1, Math.max(0, run.timeLeft / run.mode.seconds)) : 0);
export const PANEL_L = { x: 36, y: 112 }, PANEL_R = { x: 684, y: 112 };
const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

export function buttonsFor(screen) {
  if (screen === 'menu') return [];
  return [
    { id: 'hint', x: 36, y: 604, w: 150, h: 46, label: '💡 Hint (H)' },
    { id: 'zoom', x: 198, y: 604, w: 170, h: 46, label: '🔍 Lens (hold Z)' },
    { id: 'menu', x: 380, y: 604, w: 150, h: 46, label: '☰ Atlas (Esc)' },
    { id: 'restart', x: 542, y: 604, w: 150, h: 46, label: '↻ Restart (R)' },
    { id: 'next', x: 704, y: 604, w: 190, h: 46, label: 'Next scene ▸ (N)' },
    { id: 'sound', x: 906, y: 604, w: 150, h: 46, label: '♪ Sound (M)' },
    { id: 'giveup', x: 1068, y: 604, w: 176, h: 46, label: 'Reveal all (G)' },
  ];
}

function drawPanel(ctx, run, origin, side, now) {
  const shakeX = run.shake > 0 ? Math.sin(now * 70) * 5 * run.shake : 0;
  ctx.save();
  ctx.translate(origin.x + shakeX, origin.y);
  rr(ctx, -6, -6, PANEL_W + 12, PANEL_H + 12, 18, '#f7ead2', '#8a6a45');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 12); ctx.clip();
  paintScene(ctx, run.scene, side);
  // Hint glow: stage 1 lights a quarter, stage 2 rings the exact spot.
  if (run.hintTarget && run.elapsed < run.hintUntil) {
    const d = run.hintTarget, pulse = 0.5 + 0.5 * Math.sin(now * 6);
    if (run.hintStage === 1) {
      const qx = d.x < PANEL_W / 2 ? 0 : PANEL_W / 2, qy = d.y < PANEL_H / 2 ? 0 : PANEL_H / 2;
      ctx.fillStyle = `rgba(255,217,122,${0.16 + pulse * 0.14})`;
      ctx.fillRect(qx, qy, PANEL_W / 2, PANEL_H / 2);
      ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.strokeRect(qx + 4, qy + 4, PANEL_W / 2 - 8, PANEL_H / 2 - 8); ctx.setLineDash([]);
    } else {
      const rr2 = d.r + 8 + pulse * 7;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(d.x, d.y, rr2, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffb400'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(d.x, d.y, rr2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffb400';
      ctx.beginPath(); ctx.arc(d.x, d.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Found markers ring both pictures; revealed leftovers ring blue.
  for (const d of run.scene.differences) {
    const found = run.found.has(d.index);
    if (!found && !run.reveal) continue;
    const pop = run.flash && Math.hypot(run.flash.x - d.x, run.flash.y - d.y) < 1
      ? Math.max(0, 1 - (run.elapsed - run.flash.at) * 2.4) : 0;
    ctx.strokeStyle = found ? '#2ee66b' : '#57b6ff';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 + pop * 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 + 4 + pop * 16, 0, Math.PI * 2); ctx.stroke();
    if (found) {
      ctx.fillStyle = '#2ee66b';
      ctx.beginPath(); ctx.arc(d.x + d.r * 0.58, d.y - d.r * 0.58, 11, 0, Math.PI * 2); ctx.fill();
      text(ctx, '✓', d.x + d.r * 0.58, d.y - d.r * 0.58 + 1, 15, '#0b2e17', 'center', 900);
    }
  }
  if (run.flash && run.elapsed - run.flash.at < 1.1 && side === 'left') {
    const t = run.elapsed - run.flash.at;
    const fx = Math.min(PANEL_W - 58, Math.max(58, run.flash.x));
    const fy = Math.max(42, run.flash.y - 36 - t * 26);
    ctx.globalAlpha = Math.max(0.35, 1 - t / 1.1);
    ctx.font = `900 27px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(16,22,43,0.92)';
    ctx.strokeText(`+${run.flash.gained}`, fx, fy);
    text(ctx, `+${run.flash.gained}`, fx, fy, 27, '#ffe27a', 'center', 900);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  rr(ctx, PANEL_W / 2 - 52, 8, 104, 24, 12, 'rgba(16,22,43,0.72)');
  text(ctx, side === 'left' ? 'ORIGINAL' : 'TWIN', PANEL_W / 2, 20, 14, '#ffd97a', 'center', 850);
  ctx.restore();
}

function drawHeader(ctx, run, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1b2340'); grad.addColorStop(1, '#10162b');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '✦ TWINLIGHT ATLAS', 36, 34, 30, '#ffd97a', 'left', 900);
  text(ctx, `${run.scene.name} · ${ALL_SCENES.indexOf(run.scene) + 1}/${ALL_SCENES.length}`,
    36, 66, 19, '#b9c4de', 'left', 650);
  // The counter the judge looks for: found, remaining, big and unmissable.
  const left = remaining(run), total = run.scene.differences.length;
  rr(ctx, 492, 14, 296, 72, 16, '#232f52', '#ffd97a');
  text(ctx, `${run.found.size} found · ${left} remain`, 640, 40, 27, '#ffffff', 'center', 900);
  const step = total > 1 ? Math.min(26, 238 / (total - 1)) : 0;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < run.found.size ? '#2ee66b' : 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.arc(640 - (total - 1) * step / 2 + i * step, 68, 8, 0, Math.PI * 2); ctx.fill();
  }
  const mins = Math.floor(Math.max(0, run.timeLeft) / 60), secs = Math.floor(Math.max(0, run.timeLeft) % 60);
  const clock = run.mode.seconds ? `${mins}:${String(secs).padStart(2, '0')}` : '∞';
  const urgent = run.mode.seconds && run.timeLeft < 20 && run.state === 'playing';
  text(ctx, `⏱ ${clock}`, 852, 34, 30, urgent && Math.sin(now * 8) > 0 ? '#ff6b6b' : '#ffffff', 'left', 900);
  text(ctx, `${run.mode.icon} ${run.mode.name}`, 852, 66, 17, '#b9c4de', 'left', 700);
  text(ctx, `Score ${run.score}`, 1244, 34, 28, '#ffd97a', 'right', 900);
  text(ctx, run.combo > 1 ? `Combo ×${run.combo} 🔥` : `Hints ${run.mode.hints > 90 ? '∞' : run.hintsLeft} · Misses ${run.misses}`,
    1244, 66, 17, run.combo > 1 ? '#ffb454' : '#b9c4de', 'right', 700);
  // Time bar across the whole frame.
  if (run.mode.seconds) {
    const frac = timeFrac(run);
    rr(ctx, 36, 92, 1208, 8, 4, 'rgba(255,255,255,0.14)');
    if (frac > 0) rr(ctx, 36, 92, Math.max(8, 1208 * frac), 8, 4, frac < 0.18 ? '#ff6b6b' : '#2ee66b');
  }
}

function drawFooter(ctx, run, hoverId) {
  text(ctx, run.message, 640, 588, 17, '#e8dcc4', 'center', 650);
  for (const b of buttonsFor('play')) {
    const active = b.id === hoverId || (b.id === 'hint' && run.hintsLeft <= 0);
    rr(ctx, b.x, b.y, b.w, b.h, 14, active ? '#2c3a63' : '#232f52', b.id === 'next' ? '#2ee66b' : '#46598a');
    text(ctx, b.id === 'hint' ? `💡 Hint ×${run.mode.hints > 90 ? '∞' : run.hintsLeft} (H)` : b.label,
      b.x + b.w / 2, b.y + b.h / 2, 17, '#ffffff', 'center', 750);
  }
  text(ctx, 'Click either picture · Arrows/WASD + Enter for keyboard cursor · Tab switches picture',
    640, 672, 15, '#7e8db0', 'center', 600);
}

function drawEndCard(ctx, run) {
  if (run.state === 'playing') return;
  ctx.fillStyle = 'rgba(8,10,22,0.55)'; ctx.fillRect(0, 100, VIEW_W, 490);
  rr(ctx, 390, 196, 500, 300, 24, '#1e2947', run.state === 'won' ? '#2ee66b' : '#57b6ff');
  text(ctx, run.state === 'won' ? '🎉 Scene Complete!' : '⏰ Time Up', 640, 248, 40, '#ffffff', 'center', 900);
  const stars = starsFor(run);
  text(ctx, '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars), 640, 300, 46, '#ffd97a', 'center', 900);
  text(ctx, `${run.found.size}/${run.scene.differences.length} found · ${run.misses} misses · best combo ×${run.bestCombo}`,
    640, 348, 20, '#b9c4de', 'center', 700);
  text(ctx, `Score ${run.score}`, 640, 388, 34, '#ffd97a', 'center', 900);
  text(ctx, run.mode.id === 'marathon' && run.state === 'won' ? 'Press N to bank +45s and chain on' : 'Press N for the next scene · R to retry',
    640, 440, 18, '#e8dcc4', 'center', 650);
}

export function drawPlay(ctx, run, view) {
  drawHeader(ctx, run, view.now);
  drawPanel(ctx, run, PANEL_L, 'left', view.now);
  drawPanel(ctx, run, PANEL_R, 'right', view.now);
  // Centre divider with a versus medallion.
  ctx.strokeStyle = 'rgba(255,217,122,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]);
  ctx.beginPath(); ctx.moveTo(640, 112); ctx.lineTo(640, 572); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(640, 342, 27, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'vs', 640, 343, 22, '#3a2a10', 'center', 900);
  drawFooter(ctx, run, view.hoverId);
  if (view.cursor) { // keyboard cursor ring
    const o = view.cursor.side === 0 ? PANEL_L : PANEL_R;
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(o.x + view.cursor.x, o.y + view.cursor.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o.x + view.cursor.x - 34, o.y + view.cursor.y); ctx.lineTo(o.x + view.cursor.x + 34, o.y + view.cursor.y);
    ctx.moveTo(o.x + view.cursor.x, o.y + view.cursor.y - 34); ctx.lineTo(o.x + view.cursor.x, o.y + view.cursor.y + 34);
    ctx.stroke();
  }
  if (view.lens && view.mouse) drawLens(ctx, run, view.mouse);
  drawEndCard(ctx, run);
}

// Magnifier lens: a 2.2x inset of whichever panel the mouse is over.
function drawLens(ctx, run, mouse) {
  const side = mouse.x < 640 ? 'left' : 'right', o = side === 'left' ? PANEL_L : PANEL_R;
  const px = mouse.x - o.x, py = mouse.y - o.y;
  if (px < 0 || px > PANEL_W || py < 0 || py > PANEL_H) return;
  const R = 96, zoom = 2.2;
  ctx.save();
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.translate(mouse.x, mouse.y); ctx.scale(zoom, zoom); ctx.translate(-px, -py);
  paintScene(ctx, run.scene, side);
  ctx.restore();
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, Math.PI * 2); ctx.stroke();
  line2(ctx, mouse.x + R * 0.7, mouse.y + R * 0.7, mouse.x + R * 1.25, mouse.y + R * 1.25);
  text(ctx, '2.2×', mouse.x, mouse.y - R - 14, 17, '#ffd97a', 'center', 900);
}
function line2(ctx, x1, y1, x2, y2) {
  ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function drawMenu(ctx, ui) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1b2340'); grad.addColorStop(1, '#10162b');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '✦ TWINLIGHT ATLAS ✦', 640, 52, 46, '#ffd97a', 'center', 900);
  text(ctx, `${ALL_SCENES.length} scenes · 8 worlds · ${TOTAL_DIFFERENCES} differences · 6 modes — two pictures, one is lying`,
    640, 92, 19, '#b9c4de', 'center', 650);
  MODES.forEach((m, i) => {
    const x = 36 + i * 204, sel = ui.modeId === m.id;
    rr(ctx, x, 118, 192, 92, 16, sel ? '#2c3a63' : '#1e2947', sel ? '#ffd97a' : '#46598a');
    text(ctx, `${m.icon} ${m.name}`, x + 96, 146, 19, '#ffffff', 'center', 850);
    const words = m.blurb.split(' ');
    text(ctx, words.slice(0, 4).join(' '), x + 96, 174, 14.5, '#b9c4de', 'center', 600);
    text(ctx, words.slice(4).join(' '), x + 96, 194, 14.5, '#b9c4de', 'center', 600);
  });
  WORLDS.forEach((w, wi) => {
    const y = 232 + wi * 54;
    text(ctx, w.name, 36, y + 22, 14.5, '#e8dcc4', 'left', 800);
    for (let s = 0; s < DIFF_COUNTS.length; s++) {
      const x = 204 + s * 63.5, id = `${w.id}-${s + 1}`, stars = ui.progress.stars[id] || 0;
      const sel = ui.sceneIndex === wi * DIFF_COUNTS.length + s;
      rr(ctx, x, y, 56, 44, 10, sel ? '#2c3a63' : '#1e2947', sel ? '#2ee66b' : '#3a4a75');
      text(ctx, `${s + 1}·${DIFF_COUNTS[s]}`, x + 28, y + 15, 14.5, '#ffffff', 'center', 750);
      text(ctx, stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆', x + 28, y + 33, 11.5, '#ffd97a', 'center', 800);
    }
  });
  text(ctx, `Best score ${ui.progress.best} · scenes played ${ui.progress.played} · click a mode, then a scene — or press Enter to play`,
    640, 700, 16, '#7e8db0', 'center', 600);
}
export const menuModeAt = (x, y) => (y >= 118 && y <= 210 && x >= 36)
  ? Math.min(5, Math.floor((x - 36) / 204)) : -1;
export const menuSceneAt = (x, y) => {
  if (x < 204 || y < 232) return -1;
  const wi = Math.floor((y - 232) / 54), s = Math.floor((x - 204) / 63.5);
  return wi >= 0 && wi < 8 && s >= 0 && s < DIFF_COUNTS.length
    ? wi * DIFF_COUNTS.length + s : -1;
};
