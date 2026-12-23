// Generates public/og-image.png (1200x630, the preview image for links) and public/apple-touch-icon.png (180x180).
// Needs a local Chromium or Chrome (set CHROME=/path/to/chrome to override). Run: make og-image
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? ['chromium', 'google-chrome-stable', 'google-chrome'].find((c) => {
  try {
    execFileSync('which', [c], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
});
if (!chrome) throw new Error('No Chromium/Chrome found; set CHROME=/path/to/chrome');

const font = (pkg, file) => pathToFileURL(join(root, 'node_modules', pkg, 'files', file)).href;
const lovdata = JSON.parse(readFileSync(join(root, 'public/data/lovdata.json'), 'utf8'));
const nb = (n) => n.toLocaleString('nb-NO');

const css = `
@font-face { font-family: Serif; font-weight: 200 900; src: url(${font('@fontsource-variable/source-serif-4', 'source-serif-4-latin-wght-normal.woff2')}); }
@font-face { font-family: Mono; font-weight: 600; src: url(${font('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff2')}); }
* { box-sizing: border-box; margin: 0; }
body { background: #efeadd; }
.stamp { font: 600 34px Mono; letter-spacing: .12em; text-transform: uppercase; padding: 6px 20px;
  border: 5px double currentColor; border-radius: 8px; display: inline-block; opacity: .85; }
`;

const og = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
body { width: 1200px; height: 630px; padding: 44px 60px; }
.letter { position: relative; height: 100%; background: #fffdf8; border: 1px solid #d9d3c3; padding: 44px 56px;
  box-shadow: 0 20px 50px -25px rgba(0,0,0,.35); }
.top { display: flex; justify-content: space-between; font: 600 19px Mono; color: #55534d;
  border-bottom: 1px solid #d9d3c3; padding-bottom: 18px; }
.eyebrow { font: 600 22px Mono; letter-spacing: .3em; color: #c8102e; margin: 34px 0 10px; }
h1 { font: 680 68px/1.05 Serif; color: #1d1d1b; letter-spacing: -.01em; max-width: 640px; }
.facts { font: 400 27px/1.4 Serif; color: #1d1d1b; margin-top: 22px; max-width: 700px; }
.stamps { position: absolute; right: 56px; top: 150px; display: flex; flex-direction: column; align-items: flex-end; gap: 30px; }
.red { color: #c8102e; transform: rotate(-9deg); }
.blue { color: #00205b; transform: rotate(6deg); }
.url { position: absolute; left: 56px; bottom: 34px; font: 600 20px Mono; color: #55534d; }
.potato { position: absolute; right: 70px; bottom: 34px; }
</style></head><body><div class="letter">
<div class="top"><span>Avdeling for midlertidige løsninger</span><span>Vår ref. 1996/0498-MIDL</span></div>
<div class="eyebrow">VEDTAK</div>
<h1>om at Norge har ganske mange regler</h1>
<p class="facts">${nb(lovdata.laws.count)} lover. ${nb(lovdata.regulations.count)} sentrale forskrifter.<br>Én potet, midlertidig siden 1996.</p>
<div class="stamps"><span class="stamp red">Vedtatt</span><span class="stamp blue">Midlertidig</span></div>
<svg class="potato" width="150" height="80" viewBox="140 -4 80 50">
  <path d="M150 22c-6-14 10-24 30-22 24 2 36 12 34 24-2 13-20 18-38 16-14-1-22-6-26-18z" fill="#c9a36b" stroke="#8d6c3d" stroke-width="1.5"/>
  <circle cx="168" cy="14" r="1.6" fill="#8d6c3d"/><circle cx="190" cy="22" r="1.6" fill="#8d6c3d"/><circle cx="178" cy="30" r="1.4" fill="#8d6c3d"/>
</svg>
<div class="url">vedtak.devgeek.io · satire med ekte tall</div>
</div></body></html>`;

const icon = `<!doctype html><html><head><meta charset="utf-8"><style>${css}
body { width: 180px; height: 180px; display: grid; place-items: center; background: #f7f4ec; }
.ring { width: 140px; height: 140px; border: 12px solid #c8102e; border-radius: 50%; display: grid; place-items: center;
  font: 600 72px Mono; color: #c8102e; }
</style></head><body><div class="ring">V</div></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'vedtak-og-'));
function shoot(name, html, w, h) {
  const file = join(dir, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${w},${h}`,
    '--virtual-time-budget=3000',
    `--screenshot=${join(root, 'public', `${name}.png`)}`,
    pathToFileURL(file).href,
  ], { stdio: 'ignore' });
  console.log(`  wrote public/${name}.png`);
}
shoot('og-image', og, 1200, 630);
shoot('apple-touch-icon', icon, 180, 180);
