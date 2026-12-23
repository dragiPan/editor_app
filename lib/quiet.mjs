// Ciscenje zvuka u pauzama govora (npr. mljackanje, klikovi usta, gutanje): zadati delovi originalnog zvuka se meko
// pretope u „zvuk prostorije“ (tihi sum sobe iz cistih pauza istog snimka), da pauza ne zvuci kao digitalna tisina.
// edit.json: "quiet": { "ranges": [[od, do], ...], "tone": [[od, do], ...], "fade": 0.03 }  (sekunde klipa)
// Rezultat je WAV u kesu (ulaz se ne menja); graf ga koristi umesto zvuka iz ulaza.
import { existsSync, statSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { hash } from './util.mjs';

const SR = 48000;

function decode(src) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', src, '-map', '0:a:0', '-ac', '2', '-ar', String(SR), '-f', 'f32le', 'pipe:1'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error('quiet: dekodiranje zvuka nije uspelo: ' + r.stderr?.toString());
  const b = r.stdout;
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
}

/** Petlja zvuka prostorije duzine n uzoraka (stereo, preplet): delovi tone[] spojeni pretapanjem, pa ponavljani. */
function toneBed(x, tone, n, xf = Math.round(0.04 * SR)) {
  const pieces = tone.map(([a, b]) => x.subarray(Math.round(a * SR) * 2, Math.round(b * SR) * 2));
  const out = new Float32Array(n * 2);
  let pos = 0, k = 0;
  while (pos < n) {
    const p = pieces[k++ % pieces.length];
    const len = p.length / 2;
    const start = pos === 0 ? 0 : pos - xf;            // preklapanje sa prethodnim komadom
    for (let i = 0; i < len && start + i < n; i++) {
      const o = start + i;
      const gin = pos === 0 || i >= xf ? 1 : Math.sin((i / xf) * Math.PI / 2);   // jednaka snaga (nekorelisan sum)
      const gout = i >= len - xf ? Math.cos(((i - (len - xf)) / xf) * Math.PI / 2) : 1;
      const g = gin * gout;
      out[o * 2] += p[i * 2] * g; out[o * 2 + 1] += p[i * 2 + 1] * g;
    }
    pos = start + len;
  }
  return out;
}

export function quietAudio(src, quiet, cacheDir) {
  const ranges = (quiet.ranges || []).map(([a, b]) => [Number(a), Number(b)]).filter(([a, b]) => b > a);
  const tone = (quiet.tone || []).map(([a, b]) => [Number(a), Number(b)]).filter(([a, b]) => b - a > 0.15);
  if (!ranges.length) return null;
  const fade = Number(quiet.fade ?? 0.03);
  const st = statSync(src);
  const out = path.join(cacheDir, `zvuk-tiho-${hash([path.basename(src), st.size, st.mtimeMs, ranges, tone, fade])}.wav`);
  if (existsSync(out)) return out;
  console.log(`  ciscenje zvuka u ${ranges.length} pauza (zvuk prostorije iz ${tone.length} cistih delova)...`);
  const x = decode(src);
  const n = x.length / 2;
  const bed = tone.length ? toneBed(x, tone, n) : new Float32Array(n * 2);
  const y = new Float32Array(x);
  const F = Math.max(1, Math.round(fade * SR));
  for (const [a, b] of ranges) {
    const i0 = Math.max(0, Math.round(a * SR)), i1 = Math.min(n, Math.round(b * SR));
    for (let i = i0; i < i1; i++) {
      // original -> zvuk prostorije, meki prelaz jednake snage na obe ivice
      const u = Math.min(i - i0, i1 - 1 - i);
      const th = Math.min(1, u / F) * Math.PI / 2;
      const g = Math.cos(th), gb = Math.sin(th);
      y[i * 2] = x[i * 2] * g + bed[i * 2] * gb;
      y[i * 2 + 1] = x[i * 2 + 1] * g + bed[i * 2 + 1] * gb;
    }
  }
  const buf = Buffer.from(y.buffer, y.byteOffset, y.byteLength);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', 'pipe:0', '-c:a', 'pcm_s24le', out + '.tmp.wav'], { input: buf, maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('quiet: upis zvuka nije uspeo: ' + r.stderr?.toString());
  renameSync(out + '.tmp.wav', out);
  return out;
}
