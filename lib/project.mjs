// Projekat jednog klipa: putanje, edit.json, ulaz, titlovi, analiza.
import { existsSync, readdirSync, statSync, renameSync } from 'node:fs';
import path from 'node:path';
import { ROOT, readJson, ensureDir, probe, run, hash, FPS } from './util.mjs';
import { loadCaptions, applyRemove } from './captions.mjs';
import { prepareImage, cachedScan } from './imgscan.mjs';
import { quietAudio } from './quiet.mjs';
import { voiceAudio } from './voice.mjs';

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
  // „to“ do kraja izvora (ili dalje): klip se skraćuje na kraju, bez praznog poslednjeg dela
  if (t < probe(src).duration - 1 / FPS) keep.push([t, null]);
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

/**
 * Sirov snimak sa telefona (HEVC, polozeno 1920×1080 + oznaka rotacije, promenljiv fps): jednom se svodi na
 * 1080×1920, 30 fps CFR, x264 crf 10, u kes. Ulaz se ne menja. Ako je izvor vec 1080×1920 / 30 fps bez rotacije, vraca ga kakav jeste.
 */
function conformedSource(src, cacheDir, tag) {
  const { out: js } = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,r_frame_rate:stream_side_data=rotation', '-of', 'json', src]);
  const v = JSON.parse(js).streams?.[0] || {};
  const rot = Number((v.side_data_list || []).find((s) => s.rotation != null)?.rotation || 0);
  const fr = (s) => { const [n, d] = String(s || '0/1').split('/').map(Number); return n / (d || 1); };
  if (!rot && v.width === 1080 && v.height === 1920 && Math.abs(fr(v.r_frame_rate) - FPS) < 0.01 && Math.abs(fr(v.avg_frame_rate) - FPS) < 0.01) return src;
  const st = statSync(src);
  const out = path.join(cacheDir, `ulaz-${tag}-${hash([path.basename(src), st.size, st.mtimeMs, 'v3'])}.mov`);
  if (existsSync(out)) return out;
  console.log(`  svodim ${path.basename(src)} na 1080×1920, ${FPS} fps (rotacija ${rot}°, jednom, u kes)...`);
  // ffmpeg sam ispravlja rotaciju (autorotate); scale+crop samo za slucaj da odnos nije tacno 9:16.
  // Ulazni `-r 30`: svaki frejm telefona dobija ravnomerno vreme N/30 (telefon snima ravnomerno, razlika u trajanju je par ms).
  // NE izlazni `-r 30` / `setpts` + `-fps_mode cfr`: na HEVC snimku sa rotacijom to duplira ~40 % frejmova i izbacuje prave
  // (izmereno 14. 12. 2026: 108 od 280 frejmova), sto se vidi kao seckanje.
  run('ffmpeg', ['-v', 'error', '-y', '-r', String(FPS), '-i', src, '-vf', `scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1`,
    '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p', '-g', String(FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'pcm_s24le', '-ar', '48000', '-map', '0:v:0', '-map', '0:a:0?', out + '.tmp.mov']);
  renameSync(out + '.tmp.mov', out);
  return out;
}

/**
 * Ubrzan izvor: video sa interpolacijom pokreta (bez izbacivanja frejmova, inace seckanje), zvuk atempo (ista visina glasa).
 * Racuna se paralelno po delovima (lib/speedup.mjs), jednom, u kes. Ide na ceo neisecen snimak, pre `remove`.
 */
function spedSource(src, speed, cacheDir, skip = []) {
  const st = statSync(src);
  const key = [path.basename(src), st.size, st.mtimeMs, speed, 'mci'];
  const full = path.join(cacheDir, `brzina-${hash(key)}.mov`);
  if (existsSync(full)) return full;
  // izbaceni delovi se ne interpoliraju (stede vreme), pa kes zavisi i od njih
  const out = skip.length ? path.join(cacheDir, `brzina-${hash([...key, skip])}.mov`) : full;
  if (existsSync(out)) return out;
  console.log(`  ubrzavam ${speed}× sa interpolacijom pokreta (visina glasa ista; jednom, u kes, traje nekoliko minuta)...`);
  run('node', [path.join(ROOT, 'lib', 'speedup.mjs'), src, out + '.tmp.mov', String(speed), String(FPS), JSON.stringify(skip)]);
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
  let input = pick('input', 'ulaz.mp4', /captioned.*\.(mp4|mov|mkv)$/i) || pick('input', 'ulaz.mp4', /\.(mp4|mov|mkv)$/i);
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
  if (needInput && p.input && existsSync(p.input)) {
    const ci = conformedSource(p.input, cacheDir, 'ulaz');
    if (ci !== p.input) { p.inputRaw = p.input; p.input = ci; input = ci; }
    if (p.clean) { const cc = conformedSource(p.clean, cacheDir, 'cist'); if (cc !== p.clean) { p.clean = cc; clean = cc; } }
  }
  // „speed“: ceo snimak ubrzan (npr. 1,1), pre izbacivanja; `remove` ostaje u izvornim sekundama (deli se brzinom).
  // Sva vremena efekata u edit.json su u konacnom klipu (posle ubrzanja i izbacivanja).
  p.speed = Number(edit.speed) || 1;
  if (needInput && p.speed !== 1 && p.input && existsSync(p.input)) {
    const skip = normRemove(edit.remove).map((r) => [r.from, r.to]);
    p.input = spedSource(p.input, p.speed, cacheDir, skip); input = p.input;
    if (p.clean) { p.clean = spedSource(p.clean, p.speed, cacheDir, skip); clean = p.clean; }
  }
  p.remove = normRemove((edit.remove || []).map((r) => ({ ...r, from: Number(r.from) / p.speed, to: Number(r.to) / p.speed })));
  if (p.remove.length && input && existsSync(input)) {
    p.inputOrig = input; p.cleanOrig = p.clean;
    p.input = trimmedSource(input, p.remove, cacheDir, 'ulaz');
    if (p.clean) p.clean = trimmedSource(p.clean, p.remove, cacheDir, 'cist');
  }
  // titlovi: vremena reci se dele brzinom, pa se pomeraju za izbacene delove
  p.loadCaptions = () => {
    const c = loadCaptions(captions);
    if (p.speed !== 1 && c?.words) { const sc = (x) => ({ ...x, start: x.start / p.speed, end: x.end / p.speed }); c.words = c.words.map(sc); c.lines = (c.lines || []).map(sc); }
    return applyRemove(c, p.remove);
  };
  p.info = p.input && existsSync(p.input) ? probe(p.input) : null;
  // „quiet“: pauze govora (mljackanje, klikovi) zamenjene zvukom prostorije; zvuk ide iz kesa, ulaz se ne menja
  p.audioFile = needInput && edit.quiet && p.info?.audio ? quietAudio(p.input, edit.quiet, ensureDir(cacheDir)) : null;
  // „audio“: udarci (kucanje) uklonjeni, glas doteran za mreze, glasnoca -14 LUFS (lib/voice.mjs); takodje u kesu
  if (needInput && edit.audio && p.info?.audio) {
    // „audio.src“: zaseban izvoz zvuka (WAV iz DaVincija) umesto zvuka iz videa; mora biti iste duzine i bez quiet/remove/speed
    let a = p.audioFile || p.input;
    if (edit.audio.src) {
      if (edit.quiet || p.remove.length || p.speed !== 1) throw new Error('audio.src ne ide zajedno sa quiet, remove ili speed.');
      a = path.resolve(dir, edit.audio.src);
      if (!existsSync(a)) throw new Error(`audio.src: nema fajla ${a}`);
    }
    p.audioFile = voiceAudio(a, edit.audio, ensureDir(cacheDir));
  }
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
