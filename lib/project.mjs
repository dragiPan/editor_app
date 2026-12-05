// Projekat jednog klipa: putanje, edit.json, ulaz, titlovi, analiza.
import { existsSync, readdirSync, statSync, renameSync } from 'node:fs';
import path from 'node:path';
import { ROOT, readJson, ensureDir, probe, run, hash, FPS } from './util.mjs';
import { loadCaptions, applyRemove } from './captions.mjs';
import { prepareImage, cachedScan } from './imgscan.mjs';

export const PROJ_DIR = path.join(ROOT, 'projekti');

/** edit.json "remove": [{from, to}] u sekundama izvornog klipa -> poravnato na frejmove, sortirano, bez preklapanja. */
function normRemove(list) {
  const out = [];
  for (const r of (list || []).map((x) => ({ from: Math.round(Number(x.from) * FPS) / FPS, to: Math.round(Number(x.to) * FPS) / FPS })).filter((x) => x.to > x.from).sort((a, b) => a.from - b.from)) {
    const last = out[out.length - 1];
    if (last && r.from <= last.to) last.to = Math.max(last.to, r.to); else out.push(r);
  }
  return out;
}

/**
 * Izvor bez izbacenih delova, u kesu (ulaz se nikad ne menja). Video: rez na frejm, x264 crf 10 (vizuelno bez gubitka);
 * zvuk: PCM, 12 ms utisavanja na svakom rezu (bez pucketanja), trajanje tacno kao video.
 */
function trimmedSource(src, ranges, cacheDir, tag) {
  const st = statSync(src);
  const out = path.join(cacheDir, `rez-${tag}-${hash([path.basename(src), st.size, st.mtimeMs, ranges])}.mov`);
  if (existsSync(out)) return out;
  const keep = [];
  let t = 0;
  for (const r of ranges) { if (r.from > t) keep.push([t, r.from]); t = r.to; }
  keep.push([t, null]);
  const F = [];
  keep.forEach(([a, b], i) => {
    const fa = Math.round(a * FPS), fb = b == null ? null : Math.round(b * FPS);
    F.push(`[0:v]trim=start_frame=${fa}${fb != null ? `:end_frame=${fb}` : ''},setpts=PTS-STARTPTS[v${i}]`);
    const fade = [i > 0 ? 'afade=t=in:d=0.012' : '', b != null ? `afade=t=out:st=${(b - a - 0.012).toFixed(4)}:d=0.012` : ''].filter(Boolean).join(',');
    F.push(`[0:a]atrim=start=${a.toFixed(4)}${b != null ? `:end=${b.toFixed(4)}` : ''},asetpts=PTS-STARTPTS${fade ? ',' + fade : ''}[a${i}]`);
  });
  F.push(`${keep.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${keep.length}:v=1:a=1[v][a]`);
  console.log(`  izbacujem ${ranges.map((r) => `${r.from.toFixed(2)}-${r.to.toFixed(2)} s`).join(', ')} iz ${path.basename(src)} (jednom, u kes)...`);
  run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-filter_complex', F.join(';'), '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p', '-g', String(FPS), '-r', String(FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'pcm_s24le', '-ar', '48000', out + '.tmp.mov']);
  renameSync(out + '.tmp.mov', out);
  return out;
}

export function projectDir(name) {
  // klip je u projekti/<ime>/; rezerva: fascikla istog imena u korenu (npr. vlasnik je napravio „MY STORY“ tamo)
  let d = path.isAbsolute(name) ? name : path.join(PROJ_DIR, name);
  if (!existsSync(d) && existsSync(path.join(ROOT, name))) d = path.join(ROOT, name);
  if (!existsSync(d)) throw new Error(`Nema klipa "${name}" (${d}). Napravi ga sa: node rkv.mjs new ${name} <video> [titlovi.dpxproj]`);
  return d;
}

function firstMatch(dir, re) {
  return readdirSync(dir).filter((f) => re.test(f) && !f.startsWith('_')).sort()[0];
}

export function loadProject(name, { needInput = true } = {}) {
  const dir = projectDir(name);
  const editFile = path.join(dir, 'edit.json');
  const edit = existsSync(editFile) ? readJson(editFile) : { effects: [] };
  const pick = (field, defName, re) => {
    if (edit[field]) return path.resolve(dir, edit[field]);
    if (existsSync(path.join(dir, defName))) return path.join(dir, defName);
    const f = firstMatch(dir, re);
    return f ? path.join(dir, f) : null;
  };
  // ulaz = izvoz SA titlovima (DPX Captions, ime sadrzi „captioned“); clean = isti klip BEZ titlova (DaVinci izvoz)
  const input = pick('input', 'ulaz.mp4', /captioned.*\.(mp4|mov|mkv)$/i) || pick('input', 'ulaz.mp4', /\.(mp4|mov|mkv)$/i);
  let clean = edit.clean ? path.resolve(dir, edit.clean) : null;
  if (!clean && input && /captioned/i.test(path.basename(input))) {
    const c = readdirSync(dir).filter((f) => /\.(mp4|mov|mkv)$/i.test(f) && !/captioned/i.test(f) && !f.startsWith('_'));
    if (c.length === 1) clean = path.join(dir, c[0]);
  }
  const captions = pick('captions', 'titlovi.dpxproj', /\.dpxproj$/i) || pick('_srt', 'titlovi.srt', /\.srt$/i);
  const edl = pick('edl', 'rezovi.edl', /\.edl$/i);
  if (needInput && (!input || !existsSync(input))) throw new Error(`Nema ulaznog videa u ${dir} (ocekuje se ulaz.mp4 ili "input" u edit.json).`);
  const outDir = ensureDir(path.join(dir, 'izlaz'));
  const cacheDir = ensureDir(path.join(outDir, '.kes'));
  const analysisFile = path.join(outDir, '_analiza.json');
  const p = {
    name: path.basename(dir), dir, editFile, edit, input, clean: clean && existsSync(clean) ? clean : null, captions, edl, outDir, cacheDir, analysisFile,
    analysis: existsSync(analysisFile) ? readJson(analysisFile) : null,
  };
  // izbaceni delovi (vlasnikova greska u snimku): oba izvora se seku isto, u kesu; titlovi se pomeraju (captions.applyRemove)
  p.remove = normRemove(edit.remove);
  if (p.remove.length && input && existsSync(input)) {
    p.inputOrig = input; p.cleanOrig = p.clean;
    p.input = trimmedSource(input, p.remove, cacheDir, 'ulaz');
    if (p.clean) p.clean = trimmedSource(p.clean, p.remove, cacheDir, 'cist');
  }
  p.loadCaptions = () => applyRemove(loadCaptions(captions), p.remove);
  p.info = p.input && existsSync(p.input) ? probe(p.input) : null;
  if (p.analysis && p.analysis.input !== path.basename(p.input || '')) p.analysisStale = true;
  p.scanFile = path.join(outDir, '_slike.json');
  p.prepareImage = (file, opts) => prepareImage(file, { ...opts, cacheDir });
  // analiza slike (img): trazi izlaz/_slike.json u fascikli slike ili iznad nje (slika moze biti iz drugog klipa)
  p.imageScan = (file) => {
    for (let d = path.dirname(file), k = 0; k < 3; k++, d = path.dirname(d)) { const f = path.join(d, 'izlaz', '_slike.json'); if (existsSync(f)) return cachedScan(f, path.basename(file)); }
    return null;
  };
  p.resolveSrc = (src) => {
    for (const c of [path.resolve(dir, src), path.resolve(ROOT, src)]) if (existsSync(c)) return c;
    throw new Error(`Ne postoji fajl "${src}" (trazeno u klipu i u korenu projekta). Skini ga sa: node rkv.mjs asset ...`);
  };
  return p;
}
