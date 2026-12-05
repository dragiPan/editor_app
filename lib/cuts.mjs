// Mesta rezova: EDL iz DaVinci-ja (tacno) ili scdet (detekcija u slici), kes po ulazu.
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { run, readJson, writeJson, hash, FPS } from './util.mjs';

/** EDL (CMX3600): vremena "record in" svakog dogadjaja posle prvog = rezovi. */
export function parseEdl(file, fps = FPS) {
  const tc = (s) => { const [h, m, sec, f] = s.split(/[:;]/).map(Number); return h * 3600 + m * 60 + sec + f / fps; };
  const recIns = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\d{3,}\s+\S+\s+\S+\s+\S+\s+(?:\d+\s+)?(\d\d:\d\d:\d\d[:;]\d\d)\s+(\d\d:\d\d:\d\d[:;]\d\d)\s+(\d\d:\d\d:\d\d[:;]\d\d)\s+(\d\d:\d\d:\d\d[:;]\d\d)/);
    if (m) recIns.push(tc(m[3]));
  }
  if (!recIns.length) return [];
  const t0 = Math.min(...recIns);
  return [...new Set(recIns.map((t) => Math.round((t - t0) * fps) / fps))].filter((t) => t > 0).sort((a, b) => a - b).map((t) => ({ t, score: 100, src: 'edl' }));
}

/** scdet nad umanjenim videom; vraca sve kandidate sa skorom >= 2 (kesirano). */
export function detectCuts(input, cacheDir) {
  const st = statSync(input);
  const f = path.join(cacheDir, `scdet-${hash([input, st.size, st.mtimeMs])}.json`);
  if (existsSync(f)) return readJson(f);
  const { err } = run('ffmpeg', ['-hide_banner', '-i', input, '-an', '-vf', 'scale=270:-2,scdet=threshold=2:sc_pass=1,metadata=print', '-f', 'null', '-'], { allowFail: true });
  const out = [];
  let t = null;
  for (const line of err.split('\n')) {
    const m = line.match(/pts_time:([\d.]+)/); if (m) t = Number(m[1]);
    const s = line.match(/lavfi\.scd\.score=([\d.]+)/); if (s && t != null) { out.push({ t: Math.round(t * FPS) / FPS, score: Number(s[1]), src: 'scdet' }); t = null; }
  }
  writeJson(f, out);
  return out;
}

export function loadCuts(project) {
  if (project.edl && existsSync(project.edl)) return { cuts: parseEdl(project.edl), src: 'edl' };
  return { cuts: detectCuts(project.input, project.cacheDir), src: 'scdet' };
}

/** Najblizi rez u prozoru oko t. EDL: najblizi; scdet: najjaci u prozoru (skor >= 4). */
export function findCut(t, { cuts, src }, win = 0.5) {
  const near = cuts.filter((c) => Math.abs(c.t - t) <= win);
  if (!near.length) {
    const best = [...cuts].sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t)).slice(0, 3);
    return { err: `nema reza u ± ${win} s od ${t.toFixed(2)} s`, cands: best.map((c) => `${c.t.toFixed(2)}s${src === 'scdet' ? ` (skor ${c.score.toFixed(0)})` : ''}`) };
  }
  if (src === 'edl') return { ...near.sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0], how: 'EDL' };
  const best = near.sort((a, b) => b.score - a.score)[0];
  if (best.score < 4) return { err: `slab rez kod ${best.t.toFixed(2)} s (skor ${best.score.toFixed(1)}); proveri ili dodaj rezovi.edl`, cands: [`${best.t.toFixed(2)}s`] };
  return { ...best, how: `scdet ${best.score.toFixed(0)}` };
}
