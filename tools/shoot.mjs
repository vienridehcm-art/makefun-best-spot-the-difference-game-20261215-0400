// Screenshot + play-test driver: headless Chromium over the DevTools pipe,
// no dependencies. Takes the 6 judge screenshots from real ?shot= play
// states (the dossier cap is 4 screenshots), then play-tests real input:
// a letterboxed click on a declared
// difference, and two hint presses whose exact ring must render gold pixels.
// Usage: node tools/shoot.mjs
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = pathToFileURL(join(root, 'game', 'index.html')).href;
const SHOTS = [
  { name: '1-harbor-classic.jpg', query: '?shot=1' },
  { name: '2-garden-hint.jpg', query: '?shot=2' },
  { name: '3-atlas-overview.jpg', query: '?shot=5' },
  { name: '4-farm-marathon.jpg', query: '?shot=6' },
];
const chrome = spawn('/opt/hatch/bin/hatch-chromium-sandbox', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--hide-scrollbars', '--allow-file-access-from-files',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--window-size=1280,720', '--force-device-scale-factor=1',
  '--remote-debugging-pipe',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let msgId = 0, pipeBuffer = Buffer.alloc(0);
const pending = new Map(), errors = [], requests = [];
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
    else if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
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
await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

for (const shot of SHOTS) {
  await S('Page.navigate', { url: base + shot.query });
  await sleep(1400);
  const { data } = await S('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(join(root, 'screenshots', shot.name), Buffer.from(data, 'base64'));
  console.log('shot', shot.name, Math.round(Buffer.from(data, 'base64').length / 1024) + 'KiB');
}
// Play-test at a non-16:9 viewport (1600x720, side letterbox bars): fresh
// game, click the first declared difference of scene 5 (harbor-5, classic)
// where it is actually drawn, and read the live status line.
await S('Emulation.setDeviceMetricsOverride', { width: 1600, height: 720, deviceScaleFactor: 1, mobile: false });
await S('Page.navigate', { url: base });
await sleep(1200);
const before = await S('Runtime.evaluate', {
  expression: `document.getElementById('status').textContent`, returnByValue: true,
});
const click = await S('Runtime.evaluate', {
  expression: `import('./src/scenes.js').then(m => {
    const d = m.ALL_SCENES[4].differences[0];
    const c = document.getElementById('game'), r = c.getBoundingClientRect();
    const scale = Math.min(r.width / 1280, r.height / 720);
    const x = r.left + (r.width - 1280 * scale) / 2 + (36 + d.x) * scale;
    const y = r.top + (r.height - 720 * scale) / 2 + (112 + d.y) * scale;
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true }));
    return document.getElementById('status').textContent;
  })`,
  awaitPromise: true, returnByValue: true,
});
console.log('status before:', before.result.value);
console.log('status after letterboxed click:', click.result.value);
// Real hint flow: H (quadrant) then H (exact ring) — count rendered gold
// ring pixels (#ffb400) on the live canvas to prove the ring is drawn.
const hint = await S('Runtime.evaluate', {
  expression: `new Promise((resolve) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' }));
    setTimeout(() => {
      const c = document.getElementById('game');
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let gold = 0;
      for (let i = 0; i < data.length; i += 4)
        if (Math.abs(data[i]-255) < 25 && Math.abs(data[i+1]-180) < 30 && data[i+2] < 40) gold++;
      resolve(JSON.stringify({ gold,
        status: document.getElementById('status').textContent }));
    }, 350);
  })`,
  awaitPromise: true, returnByValue: true,
});
const hintResult = JSON.parse(hint.result.value);
console.log('hint exact-ring gold pixels:', hintResult.gold, '|', hintResult.status);
const network = requests.filter((u) => !u.startsWith('file://'));
console.log('network requests:', network.length, network);
console.log('page errors:', errors.length, errors);
chrome.kill();
if (errors.length || network.length) process.exit(1);
if (!/1 found/.test(click.result.value || '')) { console.error('letterboxed click did not register a find'); process.exit(1); }
if (!(hintResult.gold > 200)) { console.error('hint exact ring did not render'); process.exit(1); }
console.log('SHOOT + PLAY-TEST PASS');
process.exit(0);
