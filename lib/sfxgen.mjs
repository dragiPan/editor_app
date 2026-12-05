// Generator zvucnih efekata (cist JS -> WAV 48 kHz stereo). Bez licence, isti rezultat za iste parametre.
import { writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ensureDir, hash, rel } from './util.mjs';

const SR = 48000;

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

/** State-variable filter (bandpass/lowpass) sa promenljivom frekvencijom. */
function svf() {
  let low = 0, band = 0;
  return (x, fc, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(fc, SR / 6)) / SR);
    low += f * band; const high = x - low - q * band; band += f * high;
    return { low, band, high };
  };
}
const env = (t, a, d, dur) => (t < a ? t / a : t > dur - d ? Math.max(0, (dur - t) / d) : 1);

export const RECIPES = {
  whoosh: { doc: 'sum vazduha koji prolazi (prelaz, ulaz naslova). opts: dur 0.6, pitch 1, dir up|down', defaults: { dur: 0.6, pitch: 1, dir: 'up' } },
  riser: { doc: 'rastuci zvuk pred otkrivanje (pre naslova/broja). opts: dur 1.5, pitch 1', defaults: { dur: 1.5, pitch: 1 } },
  pop: { doc: 'mek „pop“ za pojavu elementa/stavke liste. opts: pitch 1', defaults: { dur: 0.14, pitch: 1 } },
  click: { doc: 'kratak klik (UI, stavke). opts: pitch 1', defaults: { dur: 0.05, pitch: 1 } },
  tick: { doc: 'tihi tik (brojac). opts: pitch 1', defaults: { dur: 0.03, pitch: 1 } },
  ding: { doc: 'meko zvono (uspeh, kljucna poruka). opts: dur 1.2, pitch 1', defaults: { dur: 1.2, pitch: 1 } },
  impact: { doc: 'dubok mek udarac (naglasak, rez). opts: dur 0.8, pitch 1', defaults: { dur: 0.8, pitch: 1 } },
  beep: { doc: 'klasican TV bip za cenzuru psovke (sinus 1 kHz). opts: dur 0.6, freq 1000', defaults: { dur: 0.6, freq: 1000 } },
  chomp: { doc: 'krckav zalogaj u stilu igrica (zrnast sum). opts: pitch 1, seed 1 (razliciti seed = razlicit zalogaj)', defaults: { dur: 0.17, pitch: 1, seed: 1 } },
  shimmer: { doc: 'svetlucavi akord (kruna, zavrsna kartica). opts: dur 1.6, pitch 1', defaults: { dur: 1.6, pitch: 1 } },
  punch: { doc: 'mek crtani udarac (pesnica u kutiju): kratak tup „tap“ + prigusen pljesak. opts: pitch 1, seed 1', defaults: { dur: 0.2, pitch: 1, seed: 1 } },
  alarm: { doc: 'komicni alarm „ui-uu“ (dva tona koja se smenjuju, mekan zvuk). opts: dur 1.6, pitch 1, rate 2.6 (smena u s)', defaults: { dur: 1.6, pitch: 1, rate: 2.6 } },
};

function synth(name, o) {
  const n = Math.round(o.dur * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  const rnd = rng(hash([name, o]).split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const p = o.pitch || 1;
  if (name === 'whoosh') {
    const fl = svf(), fr = svf();
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = t / o.dur;
      const sweep = o.dir === 'down' ? 1 - x : x;
      const fc = (250 + 3200 * Math.pow(sweep, 1.6)) * p;
      const peak = 0.62;
      const e = x < peak ? Math.pow(x / peak, 2) : Math.pow((1 - x) / (1 - peak), 1.5);
      const pan = x;                                   // levo -> desno
      L[i] = fl(rnd(), fc, 0.9).band * e * 2.2 * (1 - pan * 0.6);
      R[i] = fr(rnd(), fc * 1.03, 0.9).band * e * 2.2 * (0.4 + pan * 0.6);
    }
  } else if (name === 'riser') {
    const f1 = svf(); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = t / o.dur;
      const fc = (400 + 4000 * x * x) * p;
      const e = Math.pow(x, 1.8) * env(t, 0.01, 0.04, o.dur);
      ph += (2 * Math.PI * (180 + 700 * x * x) * p) / SR;
      const v = f1(rnd(), fc, 1.2).band * 1.6 + Math.sin(ph) * 0.25;
      L[i] = R[i] = v * e;
    }
  } else if (name === 'pop' || name === 'click' || name === 'tick') {
    let ph = 0; const f1 = svf();
    const base = name === 'pop' ? 900 : name === 'click' ? 2400 : 3200;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = base * p * (name === 'pop' ? Math.exp(-t * 28) * 0.7 + 0.3 : 1);
      ph += (2 * Math.PI * f) / SR;
      const dec = Math.exp(-t * (name === 'pop' ? 38 : 160));
      const v = (Math.sin(ph) * (name === 'pop' ? 0.8 : 0.4) + f1(rnd(), base * p, 1).band * (name === 'pop' ? 0.1 : 0.5)) * dec;
      L[i] = R[i] = v * (name === 'tick' ? 0.5 : 0.9) * Math.min(1, t / 0.001);
    }
  } else if (name === 'ding' || name === 'shimmer') {
    const parts = name === 'ding' ? [[1318.5, 1, 4.2], [2637, 0.35, 6], [3955, 0.15, 9]] : [[1046.5, 0.5, 2.2], [1318.5, 0.45, 2.4], [1568, 0.4, 2.6], [2093, 0.3, 3.2], [2637, 0.18, 4]];
    for (let i = 0; i < n; i++) {
      const t = i / SR; let v = 0;
      parts.forEach(([f, a, d], k) => { const st = name === 'shimmer' ? k * 0.06 : 0; if (t >= st) v += Math.sin(2 * Math.PI * f * p * (t - st)) * a * Math.exp(-(t - st) * d); });
      v *= Math.min(1, t / 0.004) * 0.55;
      L[i] = v; R[i] = name === 'shimmer' ? v * 0.85 : v;
    }
  } else if (name === 'impact') {
    let ph = 0; const f1 = svf();
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (40 + 70 * Math.exp(-t * 9)) * p) / SR;
      const v = Math.sin(ph) * Math.exp(-t * 4.5) * 0.9 + f1(rnd(), 900 * p, 0.8).low * Math.exp(-t * 30) * 0.6;
      L[i] = R[i] = v * Math.min(1, t / 0.002);
    }
  } else if (name === 'beep') {
    for (let i = 0; i < n; i++) { const t = i / SR; L[i] = R[i] = Math.sin(2 * Math.PI * (o.freq || 1000) * t) * env(t, 0.006, 0.012, o.dur); }
  } else if (name === 'chomp') {
    // zalogaj: telo (sum 500-900 Hz, brzo opada) + 28 zrna krckanja (kratki praskovi 1,4-4 kHz)
    const r2n = rng(9301 * (o.seed || 1) + 17); const fb = svf();
    for (let i = 0; i < n; i++) { const t = i / SR; L[i] = R[i] = fb(r2n(), 650 * p, 0.9).band * Math.exp(-t * 28) * Math.min(1, t / 0.004) * 1.4; }
    for (let g = 0; g < 28; g++) {
      const t0 = Math.pow(Math.abs(r2n()), 1.6) * o.dur * 0.75, len = 0.003 + Math.abs(r2n()) * 0.006;
      const fc = (1400 + Math.abs(r2n()) * 2600) * p, amp = (0.4 + Math.abs(r2n()) * 0.6) * Math.exp(-t0 * 14);
      const fg = svf(); const i0 = Math.round(t0 * SR), nl = Math.round(len * SR), pan = r2n() * 0.3;
      for (let j = 0; j < nl && i0 + j < n; j++) { const v = fg(r2n(), fc, 0.5).band * amp * Math.sin(Math.PI * j / nl) * 2.2; L[i0 + j] += v * (1 - pan); R[i0 + j] += v * (1 + pan); }
    }
  } else if (name === 'punch') {
    // tup udarac: sinus 150->60 Hz (brzo opada) + kratak prigusen sum (pljesak kartona)
    const r2n = rng(7919 * (o.seed || 1) + 3); const fb = svf(); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (60 + 90 * Math.exp(-t * 40)) * p) / SR;
      const v = Math.sin(ph) * Math.exp(-t * 22) + fb(r2n(), 1300 * p, 0.6).band * Math.exp(-t * 55) * 1.1;
      L[i] = R[i] = v * Math.min(1, t / 0.0015);
    }
  } else if (name === 'alarm') {
    // dva tona (660/880 Hz) koja se smenjuju, trouglast talas kroz niski filter (mekse od sirene), blagi vibrato
    const fl = svf(); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const hi = Math.sin(2 * Math.PI * (o.rate || 2.6) * t / 2) > 0;
      const f = (hi ? 880 : 660) * p * (1 + 0.012 * Math.sin(2 * Math.PI * 6 * t));
      ph += f / SR; const tri = 4 * Math.abs((ph % 1) - 0.5) - 1;
      L[i] = R[i] = fl(tri, 2200, 0.8).low * env(t, 0.03, 0.25, o.dur);
    }
  } else throw new Error(`Nepoznat generator "${name}". Postoje: ${Object.keys(RECIPES).join(', ')}`);
  // normalizacija na -3 dBFS
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = peak > 0 ? 0.708 / peak : 1;
  for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
  return [L, R];
}

function wav([L, R]) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
    b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
  }
  return b;
}

/** Generise (ili uzima iz kesa) WAV i vraca putanju. */
export function generate(name, opts = {}) {
  const r = RECIPES[name];
  if (!r) throw new Error(`Nepoznat generator "${name}". Postoje: ${Object.keys(RECIPES).join(', ')}`);
  const o = { ...r.defaults, ...opts };
  const file = rel('assets', 'zvuk', 'gen', `${name}-${hash(o)}.wav`);
  if (!existsSync(file)) { ensureDir(path.dirname(file)); writeFileSync(file, wav(synth(name, o))); }
  return file;
}

/** Vreme najglasnijeg dela zvuka (s), za "align": "peak" (vrh zvuka pada tacno na sidro). */
import { spawnSync } from 'node:child_process';
const peakCache = new Map();
export function peakTime(file) {
  if (peakCache.has(file)) return peakCache.get(file);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28, windowsHide: true });
  const b = r.stdout; const n = Math.floor(b.length / 4);
  // energija u prozorima od 20 ms
  let best = 0, bi = 0;
  for (let i = 0; i + 160 <= n; i += 40) { let e = 0; for (let j = 0; j < 160; j++) { const v = b.readFloatLE((i + j) * 4); e += v * v; } if (e > best) { best = e; bi = i + 80; } }
  const t = { peak: bi / 8000, dur: n / 8000 };
  peakCache.set(file, t);
  return t;
}
