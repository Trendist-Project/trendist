// 릴스 렌더러. 사용법과 양식은 reels/README.md
//   FFMPEG=<libx264·aac가 든 ffmpeg 경로> node reels.mjs reel19-defense3 [reel20-merge ...]   (이름 생략 시 reels/ 안의 reelNN-*.js 전부)
//   ONLY_T=6.5 node reels.mjs reel19-defense3     → 6.5초 장면 한 장만 ../reels/_still-<이름>.png 로 저장(확인용)
// 프레임은 크로미엄에서 한 장씩 그려(게임 연출용 가짜 시계·고정 난수) JPEG로 ffmpeg에 흘려 넣고, 효과음+BGM(audio.py)을 섞어 mp4를 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SRC = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(SRC, '../reels');
const { chromium } = await import(pathToFileURL(path.join(SRC, 'node_modules/playwright-core/index.mjs')).href);
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const PY = process.env.PYTHON || 'python3';
const FPS = 30;

const libs = path.join(SRC, '.libs'); // 시스템 라이브러리(libnss3 등)가 없을 때만 쓰는 우회용(git 제외)
const env = fs.existsSync(libs) ? { ...process.env, LD_LIBRARY_PATH: [libs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') } : undefined;

const want = process.argv.slice(2);
const all = fs.readdirSync(path.join(SRC, 'reels')).filter((f) => /^reel\d+.*\.js$/.test(f)).map((f) => f.replace(/\.js$/, '')).sort();
const names = want.length ? want : all;
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, env });
for (const name of names) await renderOne(name);
await browser.close();

async function renderOne(name) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log(`[${name}] 페이지 오류:`, e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log(`[${name}] 콘솔 오류:`, m.text().slice(0, 160)); });
  // 게임 연출은 performance.now·Math.random을 쓴다 → 프레임마다 같은 결과가 나오게 가짜 시계와 고정 난수로 바꾼다
  await page.addInitScript(() => {
    window.__clock = 1e6; performance.now = () => window.__clock;
    let a = 0x9e3779b9; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(pathToFileURL(path.join(SRC, 'reel-stage.html')).href + `?reel=${encodeURIComponent(name)}`);
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 60000 });
  const err = await page.evaluate(() => window.__bootError);
  if (err) throw new Error(err);
  const meta = await page.evaluate(() => ({ file: window.REEL.file, duration: window.REEL.duration ?? window.R.DUR, cues: window.REEL.cues || [] }));
  const render = (t) => page.evaluate((t) => { window.__clock = 1e6 + t * 1000; window.__render(t); }, t);
  if (process.env.ONLY_T) {
    const t = Number(process.env.ONLY_T); await render(t);
    const png = path.join(OUT, `_still-${name}.png`); fs.writeFileSync(png, await page.screenshot({ type: 'png' })); console.log('still', png); await page.close(); return;
  }
  const tmp = path.join(SRC, '.tmp'); fs.mkdirSync(tmp, { recursive: true });
  const cueFile = path.join(tmp, `${name}.cues.json`), wav = path.join(tmp, `${name}.wav`);
  fs.writeFileSync(cueFile, JSON.stringify({ duration: meta.duration, cues: meta.cues }));
  const au = spawnSync(PY, [path.join(SRC, 'reels/audio.py'), 'render', cueFile, wav], { encoding: 'utf8', env: { ...process.env } });
  if (au.status !== 0) throw new Error('audio.py 실패: ' + au.stderr);
  const out = path.join(OUT, `${meta.file}.mp4`);
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-t', String(meta.duration), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(meta.duration * FPS), t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    await render(f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log(`${name} → ${out} (${frames}프레임, ${((Date.now() - t0) / 1000).toFixed(0)}초)`);
  await page.close();
}
