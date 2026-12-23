// Renderiza um vídeo desta pasta (<nome>.html) em MP4 (1080×1920, 30 fps, H.264 + AAC) com a música e gera a legenda .srt e a capa.
// Vídeos: fairuno-chegando (padrão), preco-de-turista, gorjeta-pelo-mundo, contagem-reveillon, coco-copacabana, carteira-moedas. A página diz a música (window.MUSIC).
// Uso:
//   node render.mjs                                  → saida/fairuno-chegando-pt.mp4 e -en.mp4
//   node render.mjs video=preco-de-turista           → saida/preco-de-turista-pt.mp4 e -en.mp4
//   node render.mjs video=preco-de-turista pt        → só português
//   node render.mjs stills pt 3 9                    → só prints nesses segundos (saida/still-…-pt-3.jpg), para conferir
// Precisa do Chrome instalado e do ffmpeg (variável FFMPEG, ou `npm i ffmpeg-static` nesta pasta, ou ffmpeg no PATH).
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'saida');
const FPS = 30;
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FFMPEG = process.env.FFMPEG ?? (() => { try { return createRequire(import.meta.url)('ffmpeg-static'); } catch { return 'ffmpeg'; } })();
const PORT = 9471;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(OUT, { recursive: true });
const all = process.argv.slice(2);
const VIDEO = (all.find((a) => a.startsWith('video=')) ?? 'video=fairuno-chegando').slice(6);
const args = all.filter((a) => !a.startsWith('video='));
const stills = args[0] === 'stills';
const langs = (stills ? [args[1] ?? 'pt'] : args.length ? args : ['pt', 'en']);
const times = stills ? args.slice(2).map(Number) : [];

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'fairuno-render-chrome')}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 80 && !target; i++) {
  await sleep(250);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {}
}
if (!target) { chrome.kill(); throw new Error('Chrome não abriu'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
  return r.result?.result?.value;
};
const shot = async () => Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true })).result.data, 'base64');

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });

const srtTime = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

for (const lang of langs) {
  await cdp('Page.navigate', { url: `${pathToFileURL(join(HERE, `${VIDEO}.html`)).href}?render&lang=${lang}` });
  for (let i = 0; i < 100; i++) { await sleep(150); if (await evaluate('typeof window.ready === "object"').catch(() => false)) break; }
  await evaluate('window.ready');
  await sleep(300);
  const frame = async (t) => { await evaluate(`seek(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`); return shot(); };

  if (stills) {
    for (const t of times) writeFileSync(join(OUT, `still-${VIDEO}-${lang}-${t}.jpg`), await frame(t));
    console.log(lang, 'prints:', times.join(', '));
    continue;
  }

  const duration = await evaluate('window.DURATION');
  const subs = await evaluate('window.SUBS');
  writeFileSync(join(OUT, `${VIDEO}-${lang}.srt`), subs.map(([a, b, text], i) => `${i + 1}\n${srtTime(a)} --> ${srtTime(b)}\n${text}\n`).join('\n'));
  writeFileSync(join(OUT, `${VIDEO}-capa-${lang}.jpg`), await frame((await evaluate('window.COVER')) ?? 20.5));

  const music = (await evaluate('window.MUSIC')) ?? 'musica.wav';
  if (!existsSync(join(HERE, music))) execFileSync(process.execPath, existsSync(join(HERE, music.replace('.wav', '.mjs'))) && music !== 'musica.wav' ? [join(HERE, music.replace('.wav', '.mjs')), join(HERE, music)] : [join(HERE, 'musica.mjs'), join(HERE, music), music.includes('turista') ? 'turista' : music.includes('coco') ? 'coco' : music.includes('carteira') ? 'carteira' : 'chegando'], { stdio: 'inherit' });
  const file = join(OUT, `${VIDEO}-${lang}.mp4`);
  const ff = spawn(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', join(HERE, music),
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-r', String(FPS), '-g', String(FPS * 2),
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-metadata', `language=${lang === 'en' ? 'eng' : 'por'}`,
    '-shortest', '-movflags', '+faststart', file,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(duration * FPS);
  const started = Date.now();
  for (let f = 0; f < total; f++) {
    const buf = await frame(f / FPS);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 90 === 0) process.stdout.write(`${lang} ${Math.round((f / total) * 100)}%  `);
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  console.log(`\n${lang}: ${file} (${code === 0 ? 'ok' : 'ffmpeg erro ' + code}) em ${Math.round((Date.now() - started) / 1000)} s`);
}

if (errors.length) console.log('Erros na página:', errors);
ws.close();
chrome.kill();
process.exit(0);
