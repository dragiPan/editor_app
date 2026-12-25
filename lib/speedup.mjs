// Ubrzanje klipa bez seckanja: video sa interpolacijom pokreta (minterpolate, mci), zvuk atempo (ista visina glasa).
// Izbacivanje frejmova (npr. 1,1× = svaki 11. frejm) daje vidljiv trzaj, zato se medjufrejmovi racunaju.
// minterpolate je jednonitni i spor, pa se klip deli na delove koji se racunaju paralelno (po jedan ffmpeg po jezgru).
// Pokretanje: node lib/speedup.mjs <ulaz CFR> <izlaz.mov> <brzina> [fps] [preskoci.json]
// preskoci = [[od, do], ...] u s ulaza: delovi koje „remove“ ionako izbacuje; tu se frejmovi samo prepisu (brzo), bez interpolacije.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { probe, run } from './util.mjs';

const [src, out, speedArg, fpsArg, skipArg] = process.argv.slice(2);
const speed = Number(speedArg), FPS = Number(fpsArg) || 30;
const info = probe(src);
const nIn = Math.round(info.duration * FPS);
const nOut = Math.floor((nIn - 1) / speed);

// pocetak dela mora pasti na frejm i ulaza i izlaza: speed·p ceo broj (1,1 → p = 10)
let p = 1;
while (p < 200 && Math.abs(speed * p - Math.round(speed * p)) > 1e-6) p++;
const align = (m) => Math.floor(m / p) * p;
const pre = p * Math.ceil(12 / p);                      // zagrevanje interpolacije pre dela (frejmovi se odbace)
const CPUS = os.cpus().length;
// delovi [m0, m1, brzo]: potrebni delovi se interpoliraju, preskoceni (skupljeni ka unutra, uz 3 frejma rezerve) samo prepisuju
const skip = (skipArg ? JSON.parse(skipArg) : []).map(([a, b]) => [Math.ceil(((a * FPS) / speed + 3) / p) * p, b * FPS >= nIn ? nOut : align((b * FPS) / speed - 3)]).filter(([a, b]) => b - a >= 30);
const spans = [];
let at = 0;
for (const [a, b] of skip) { if (a > at) spans.push([at, a, false]); spans.push([a, b, true]); at = b; }
if (at < nOut) spans.push([at, nOut, false]);
const need = spans.reduce((s, [a, b, f]) => s + (f ? 0 : b - a), 0);
const chunk = Math.max(60, need / CPUS);
const parts = spans.flatMap(([a, b, f]) => {
  const k = f ? 1 : Math.max(1, Math.round((b - a) / chunk));
  const e = Array.from({ length: k + 1 }, (_, i) => (i === 0 ? a : i === k ? b : align(a + ((b - a) * i) / k)));
  return e.slice(1).map((x, i) => [e[i], x, f]).filter(([x, y]) => y > x);
});
const K = parts.length;

const tmp = out + '.delovi';
if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const mi = `minterpolate=fps=${FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none`;

function part(i) {
  const [m0, m1, fast] = parts[i], ms = Math.max(0, m0 - pre);
  const js = Math.round(speed * ms), file = path.join(tmp, `d${String(i).padStart(3, '0')}.mkv`);
  const dur = ((m1 - ms + 2) * speed) / FPS + 0.3;
  const args = ['-v', 'error', '-y', '-ss', (js / FPS).toFixed(6), '-t', dur.toFixed(4), '-i', src, '-an',
    '-vf', `setpts=(PTS-STARTPTS)/${speed},${fast ? `fps=${FPS}` : mi},trim=start_frame=${m0 - ms}:end_frame=${m1 - ms},setpts=PTS-STARTPTS`,
    '-frames:v', String(m1 - m0), '-c:v', 'libx264', '-preset', 'fast', '-crf', '10', '-pix_fmt', 'yuv420p', '-threads', '1', file];
  return new Promise((res, rej) => {
    const pr = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    pr.stderr.on('data', (d) => { err += d; });
    pr.on('close', (c) => (c === 0 ? res(file) : rej(new Error(`deo ${i}: ${err.slice(-400)}`))));
  });
}

const t0 = Date.now();
let done = 0;
const files = new Array(K);
let next = 0;
const order = parts.map((_, i) => i).sort((a, b) => (parts[a][2] - parts[b][2]) || (parts[b][1] - parts[b][0]) - (parts[a][1] - parts[a][0]));   // najduzi prvi
await Promise.all(Array.from({ length: Math.min(CPUS, K) }, async () => {
  while (next < K) { const i = order[next++]; files[i] = await part(i); done++; process.stdout.write(`  ubrzanje: ${done}/${K} delova\r`); }
}));
writeFileSync(path.join(tmp, 'lista.txt'), files.map((f) => `file '${path.basename(f)}'`).join('\n'));
run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'lista.txt'), '-i', src,
  '-map', '0:v', '-map', '1:a', '-af', `atempo=${speed}`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p',
  '-g', String(FPS), '-r', String(FPS), '-fps_mode', 'cfr', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-c:a', 'pcm_s24le', '-ar', '48000', '-t', (nOut / FPS).toFixed(4), out]);
rmSync(tmp, { recursive: true, force: true });
console.log(`  ubrzanje ${speed}×: ${nOut} frejmova u ${K} delova, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
