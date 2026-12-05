// Render slojeva: preset.frame(t) -> SVG -> PNG po frejmu (paralelno, samo region elementa), isti uzastopni
// frejmovi se spajaju; izlaz je ffconcat lista + polozaj regiona.
import { existsSync, writeFileSync, openSync, writeSync, closeSync, renameSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { cpus } from 'node:os';
import path from 'node:path';
import { renderPng } from './render.mjs';
import { ensureDir, hash, W, H, FPS } from './util.mjs';

// Verzija keša = hes koda koji crta slojeve (presetovi + lib): svaka izmena koda ponistava kes sama.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const LIB = path.dirname(fileURLToPath(import.meta.url));
const codeFiles = [...readdirSync(path.join(LIB, '..', 'presets')).map((f) => path.join(LIB, '..', 'presets', f)), ...['motion.mjs', 'brand.mjs', 'icons.mjs', 'render.mjs', 'imgscan.mjs', 'layers.mjs', 'figure.mjs', 'render-worker.mjs'].map((f) => path.join(LIB, f))].filter((f) => f.endsWith('.mjs'));
const VERSION = hash(codeFiles.map((f) => readFileSync(f, 'utf8')).join('\n'));
export const FULL = { x: 0, y: 0, w: W, h: H };

const wrapSvg = (inner, region = FULL, scale = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(region.w * scale)}" height="${Math.round(region.h * scale)}" viewBox="${region.x} ${region.y} ${region.w} ${region.h}">${inner}</svg>`;

/** Region koji obuhvata sve okvire elementa + margina za pokret; poravnat na 8 px (parne dimenzije i na pola rezolucije). */
export function regionOf(boxes, pad = 72) {
  if (!boxes?.length || boxes.some((b) => b.dim || b.label === 'pozadina')) return FULL;
  const x0 = Math.min(...boxes.map((b) => b.x)) - pad, y0 = Math.min(...boxes.map((b) => b.y)) - pad;
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)) + pad, y1 = Math.max(...boxes.map((b) => b.y + b.h)) + pad;
  const a = (v, f) => Math.max(0, Math.min(f === 'x' ? W : H, v));
  const rx = Math.floor(a(x0, 'x') / 8) * 8, ry = Math.floor(a(y0, 'y') / 8) * 8;
  const rw = Math.ceil((a(x1, 'x') - rx) / 8) * 8, rh = Math.ceil((a(y1, 'y') - ry) / 8) * 8;
  return { x: rx, y: ry, w: Math.min(rw, W - rx), h: Math.min(rh, H - ry) };
}

// --- bazen radnika ---
let pool = null;
function getPool() {
  if (pool) return pool;
  const n = Math.max(1, Math.min(12, cpus().length - 2));
  const workers = Array.from({ length: n }, () => new Worker(new URL('./render-worker.mjs', import.meta.url)));
  const pending = new Map(); let next = 0; const queue = []; const idle = [...workers];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(); const job = queue.shift(); w.postMessage(Array.isArray(job.svg) ? { id: job.id, svgs: job.svg } : { id: job.id, svg: job.svg }); } };
  for (const w of workers) w.on('message', (m) => { const job = pending.get(m.id); pending.delete(m.id); idle.push(w); m.err ? job.reject(new Error(m.err)) : job.resolve(Buffer.from(m.buf.buffer, m.buf.byteOffset, m.buf.byteLength)); pump(); });
  pool = {
    run(svg) { return new Promise((resolve, reject) => { const id = next++; const job = { id, svg, resolve, reject }; pending.set(id, job); queue.push(job); pump(); }); },
    close() { workers.forEach((w) => w.terminate()); pool = null; },
  };
  return pool;
}
export function closePool() { if (pool) pool.close(); }

/**
 * Renderuje sekvencu u JEDAN fajl (PNG frejmovi jedan za drugim, ffmpeg image2pipe, 30 fps) i vraca { input, region }.
 * Jedan fajl umesto stotina: Windows skenira svaki nov fajl (~40 ms po fajlu).
 * frameFn(t) -> unutrasnji SVG (koordinate platna 1080x1920). scale: 1 (objava) ili 0.5 (nacrt).
 */
// Zamucenje u pokretu: svaki izlazni frejm = prosek SUB trenutaka unutar zatvaraca (SHUTTER deo frejma, 0,5 = 180°).
// Frejmovi bez pokreta (svi podfrejmovi isti) renderuju se jednom.
export const MB = { sub: 6, shutter: 0.5 };

export async function renderSequence({ cacheDir, key, frames, frameFn, scale = 1, region = FULL, motionBlur = true }) {
  const sub = motionBlur ? (scale < 1 ? 3 : MB.sub) : 1;
  const id = hash([VERSION, key, scale, region, sub, MB.shutter]);
  const file = path.join(ensureDir(path.join(cacheDir, 'seq')), `${id}.pngs`);
  const input = ['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', file];
  if (existsSync(file)) return { input, region, cached: true };
  const order = [];
  const uniq = new Map();
  const jobs = [];
  for (let f = 0; f < frames; f++) {
    // podfrejmovi centrirani oko trenutka frejma; posle kraja/pre pocetka se ne izlazi iz [0, trajanje)
    const subs = sub === 1 ? [frameFn(f / FPS)] : Array.from({ length: sub }, (_, k) => frameFn(Math.max(0, Math.min((frames - 1) / FPS, (f + (k / (sub - 1) - 0.5) * MB.shutter) / FPS))));
    const same = subs.every((x) => x === subs[0]);
    const keyS = same ? subs[0] : subs.join('<!--sub-->');
    if (!uniq.has(keyS)) { uniq.set(keyS, uniq.size); jobs.push(same ? wrapSvg(subs[0], region, scale) : subs.map((x) => wrapSvg(x, region, scale))); }
    order.push(uniq.get(keyS));
  }
  jobs.push(wrapSvg('', region, scale));           // providan frejm na kraju: overlay zavrsava cisto
  order.push(jobs.length - 1);
  const bufs = await Promise.all(jobs.map((s) => getPool().run(s)));
  const tmp = file + '.tmp';
  const fd = openSync(tmp, 'w');
  for (const k of order) writeSync(fd, bufs[k]);
  closeSync(fd);
  renameSync(tmp, file);
  return { input, region, cached: false, unique: uniq.size, blurred: jobs.filter(Array.isArray).length };
}

/** Jedan frejm sloja (pun kadar) kao slika (za lint zlatne boje). */
export function renderFrame(inner) { return renderPng(wrapSvg(inner)); }
export { wrapSvg };
