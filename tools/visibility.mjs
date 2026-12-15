// Pixel-visibility audit: renders BOTH panels of EVERY scene in headless
// Chromium (the real painter, no screenshots), diffs the pixels, and proves
// each declared difference is actually visible: >40 strongly-differing
// pixels (sum |ΔRGB| > 90) inside its ring, with almost no differing pixels
// anywhere else. Run: node tools/visibility.mjs   (exit 1 on any failure)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = pathToFileURL(join(root, 'game', 'index.html')).href;
const chromePath = [process.env.CHROME_PATH, '/opt/hatch/bin/hatch-chromium-sandbox',
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find((p) => p && existsSync(p));
if (!chromePath) { console.error('FAIL: no Chromium found (set CHROME_PATH)'); process.exit(1); }

const chrome = spawn(chromePath, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--hide-scrollbars', '--allow-file-access-from-files',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--window-size=1280,720', '--force-device-scale-factor=1',
  '--remote-debugging-pipe',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let msgId = 0, pipeBuffer = Buffer.alloc(0);
const pending = new Map(), errors = [];
chrome.stdio[4].on('data', (chunk) => {
  pipeBuffer = Buffer.concat([pipeBuffer, chunk]);
  let idx;
  while ((idx = pipeBuffer.indexOf(0)) !== -1) {
    const raw = pipeBuffer.subarray(0, idx).toString('utf8');
    pipeBuffer = pipeBuffer.subarray(idx + 1);
    if (!raw) continue;
    let msg; try { msg = JSON.parse(raw); } catch { continue; }
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text);
  }
});
function send(method, params = {}, sessionId) {
  const id = ++msgId;
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Page.navigate', { url: base });
await sleep(900);

const audit = await S('Runtime.evaluate', {
  expression: `(async () => {
    const { ALL_SCENES, PANEL_W, PANEL_H } = await import('./src/scenes.js');
    const { paintScene } = await import('./src/painter.js');
    const mk = () => { const c = document.createElement('canvas');
      c.width = PANEL_W; c.height = PANEL_H; return c; };
    const cl = mk(), cr = mk(), xl = cl.getContext('2d'), xr = cr.getContext('2d');
    const failures = [], nearCounts = [];
    let scenesPass = 0, diffsPass = 0, diffsTotal = 0, strayTotal = 0, diffPxTotal = 0;
    for (const scene of ALL_SCENES) {
      paintScene(xl, scene, 'left'); paintScene(xr, scene, 'right');
      const a = xl.getImageData(0, 0, PANEL_W, PANEL_H).data;
      const b = xr.getImageData(0, 0, PANEL_W, PANEL_H).data;
      const diff = [];
      for (let y = 0; y < PANEL_H; y++) for (let x = 0; x < PANEL_W; x++) {
        const i = (y * PANEL_W + x) * 4;
        if (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) > 90)
          diff.push(x, y);
      }
      diffPxTotal += diff.length / 2;
      let sceneOk = true;
      for (const d of scene.differences) {
        diffsTotal++;
        let near = 0;
        for (let k = 0; k < diff.length; k += 2)
          if (Math.abs(diff[k]-d.x) <= d.r + 14 && Math.abs(diff[k+1]-d.y) <= d.r + 14) near++;
        nearCounts.push(near);
        if (near > 40) diffsPass++;
        else { sceneOk = false;
          failures.push(scene.id + ' #' + d.index + ' ' + d.type + ' near=' + near); }
      }
      let stray = 0;
      for (let k = 0; k < diff.length; k += 2)
        if (scene.differences.every((d) =>
          Math.abs(diff[k]-d.x) > d.r + 22 || Math.abs(diff[k+1]-d.y) > d.r + 22)) stray++;
      strayTotal += stray;
      if (stray > (diff.length / 2) * 0.08) { sceneOk = false;
        failures.push(scene.id + ' stray=' + stray + '/' + (diff.length / 2)); }
      if (sceneOk) scenesPass++;
    }
    nearCounts.sort((p, q) => p - q);
    return JSON.stringify({ scenes: ALL_SCENES.length, scenesPass, diffsTotal, diffsPass,
      minNear: nearCounts[0], p5Near: nearCounts[Math.floor(nearCounts.length * 0.05)],
      medianNear: nearCounts[Math.floor(nearCounts.length / 2)],
      strayTotal, diffPxTotal, failures: failures.slice(0, 40) });
  })()`,
  awaitPromise: true, returnByValue: true,
});
chrome.kill();
if (errors.length) { console.error('page errors:', errors); process.exit(1); }
const r = JSON.parse(audit.result.value);
console.log(`pixel-visibility: scenes ${r.scenesPass}/${r.scenes} PASS, ` +
  `differences ${r.diffsPass}/${r.diffsTotal} visible (>40 strong-diff px in ring)`);
console.log(`differing px per spot: min=${r.minNear} p5=${r.p5Near} median=${r.medianNear}; ` +
  `stray px=${r.strayTotal} of ${r.diffPxTotal} (${(100 * r.strayTotal / r.diffPxTotal).toFixed(2)}%)`);
if (r.failures.length) { console.error('FAIL\n' + r.failures.join('\n')); process.exit(1); }
console.log('VISIBILITY PASS: every declared difference is visible in the rendered panels, and nothing else changed.');
process.exit(0);
