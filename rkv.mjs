#!/usr/bin/env node
// Routine King Video (rkv): dorada reelsa. Claude menja samo edit.json i pokrece komande (spec 6).
import { existsSync, copyFileSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, ensureDir, writeJson, readJson, run, fmtT, FPS } from './lib/util.mjs';
import { loadProject, PROJ_DIR } from './lib/project.mjs';
import { loadCaptions, transcriptText } from './lib/captions.mjs';
import { resolveTimeline, planText } from './lib/timeline.mjs';
import { renderGraph } from './lib/graph.mjs';
import { exportVariants } from './lib/export.mjs';
import { makeSheet } from './lib/sheet.mjs';
import { check } from './lib/check.mjs';
import { analyze, analysisText } from './lib/analyze.mjs';
import { PRESETS } from './presets/index.mjs';

const [, , cmd, ...rest] = process.argv;
const flags = {}; const args = [];
for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) { const k = rest[i].slice(2); flags[k] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true; } else args.push(rest[i]); }
const say = (s = '') => process.stdout.write(s + '\n');

function prepare(name) {
  const p = loadProject(name);
  const cap = p.loadCaptions();
  return { p, cap };
}

// Radnu fasciklu klipa vlasnik brise posle objave (zauzima prostor): podesavanja zato zive i u arhiva/<klip>.json (u repou).
function archiveEdit(p) {
  if (p.name.startsWith('_') || !existsSync(p.editFile)) return;
  copyFileSync(p.editFile, path.join(ensureDir(path.join(ROOT, 'arhiva')), `${p.name}.json`));
  say(`podesavanja sacuvana: arhiva/${p.name}.json`);
}

const C = {
  async new() {
    const [name, video, caps, edl] = args;
    if (!name) throw new Error('upotreba: new <ime> [video] [titlovi.dpxproj] [rezovi.edl]');
    const dir = path.join(PROJ_DIR, name);
    if (existsSync(path.join(dir, 'edit.json'))) throw new Error(`Klip "${name}" vec postoji.`);
    ensureDir(dir);
    const tpl = path.join(PROJ_DIR, '_sablon');
    for (const f of readdirSync(tpl)) if (!existsSync(path.join(dir, f))) copyFileSync(path.join(tpl, f), path.join(dir, f));
    const edit = { clip: name, input: 'ulaz.mp4', captions: 'titlovi.dpxproj', effects: [] };
    if (video) copyFileSync(video, path.join(dir, 'ulaz' + path.extname(video).toLowerCase())), (edit.input = 'ulaz' + path.extname(video).toLowerCase());
    if (caps) { const ext = path.extname(caps).toLowerCase(); copyFileSync(caps, path.join(dir, 'titlovi' + ext)); edit.captions = 'titlovi' + ext; }
    if (edl) copyFileSync(edl, path.join(dir, 'rezovi.edl'));
    writeJson(path.join(dir, 'edit.json'), edit);
    say(`napravljen projekti/${name}/ (kopije ulaza; originali nisu dirani)`);
    if (video) { await C.captions(); }
  },

  async captions() {
    const { p, cap } = prepare(args[0]);
    const txt = transcriptText(cap, { duration: p.info.duration });
    writeFileSync(path.join(p.outDir, '_prepis.txt'), txt);
    say(txt);
    if (cap.words.length) {
      const last = cap.words[cap.words.length - 1].end;
      if (last > p.info.duration + 0.5) say(`⚠ poslednja rec (${fmtT(last)}) je posle kraja videa (${fmtT(p.info.duration)}): da li je .dpxproj od ovog klipa?`);
    }
    if (p.info.width !== 1080 || p.info.height !== 1920 || Math.abs(p.info.fps - FPS) > 0.01) say(`✗ ulaz je ${p.info.width}×${p.info.height} @ ${p.info.fps.toFixed(2)} fps; ocekuje se 1080×1920 @ 30`);
    say('\n' + analysisText(p.analysis));
  },

  async analyze() {
    const p = loadProject(args[0]);
    const t = Date.now();
    const an = await analyze(p);
    const txt = analysisText(an);
    writeFileSync(path.join(p.outDir, '_analiza.txt'), txt);
    say(txt);
    say(`(analiza ${((Date.now() - t) / 1000).toFixed(1)} s, sacuvano u izlaz/_analiza.json)`);
  },

  async plan(quiet = false) {
    const { p, cap } = prepare(args[0]);
    const tl = resolveTimeline(p, cap);
    const pt = planText(tl, cap, p);
    if (!quiet) say(pt.text);
    return { p, cap, tl, pt };
  },

  async preview() {
    const { p, tl, pt } = await C.plan(true);
    say(pt.text.split('\n').filter((l) => /✗|⚠|GRESKE|spremno/.test(l)).join('\n'));
    let window = null;
    if (flags.only) {
      const it = tl.items.find((x) => x.i === Number(flags.only));
      if (!it || it.errors.length) throw new Error(`efekat #${flags.only} ne postoji ili ima gresku`);
      window = [Math.max(0, it.start - 1), Math.min(tl.totalDuration, it.end + 1)];
    }
    const draft = path.join(p.outDir, '_nacrt.mp4');
    const t = Date.now();
    await renderGraph(p, tl, { mode: 'draft', outFile: draft, window });
    const items = window ? tl.items.filter((x) => x.i === Number(flags.only)) : tl.items;
    const sheet = makeSheet({ draft, items, duration: tl.duration, total: tl.totalDuration, outFile: path.join(p.outDir, '_pregled.png'), workDir: path.join(p.cacheDir, 'thumbs'), zone: tl.items.length ? p.loadCaptions().zone : null, face: p.analysis?.faceMedian, window });
    say(`pregled: projekti/${p.name}/izlaz/_pregled.png (${sheet.width}×${sheet.height}) · nacrt: izlaz/_nacrt.mp4 · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  },

  async render() {
    const { p, cap, tl, pt } = await C.plan(true);
    if (pt.errors) { say(pt.text); throw new Error('render prekinut: resi greske u planu'); }
    const out = path.join(p.outDir, `${p.name}.mp4`);
    const t = Date.now();
    await renderGraph(p, tl, { mode: 'final', outFile: out });
    const ch = check(p, tl, out);
    const rep = `IZVESTAJ · ${p.name} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')}\n\n${pt.text}\n\nPROVERA KVALITETA\n${ch.text}\n\n${analysisText(p.analysis)}\n`;
    writeFileSync(path.join(p.outDir, 'izvestaj.txt'), rep);
    say(`render: izlaz/${p.name}.mp4 (${((Date.now() - t) / 1000).toFixed(1)} s)`);
    say(ch.text);
    archiveEdit(p);
    void cap;
  },

  // verzije za Instagram i TikTok, iz mastera skoro bez gubitka
  async export() {
    const { p, tl } = await C.plan(true);
    const master = path.join(p.cacheDir, 'master.mov');
    await renderGraph(p, tl, { mode: 'master', outFile: master });
    for (const r of await exportVariants(master, p.outDir, p.name)) say(`${r.pf}: ${path.basename(r.out)}, ${r.mb.toFixed(1)} MB, SSIM prema masteru ${r.ssim.toFixed(4)}`);
    archiveEdit(p);
  },

  async check() {
    const { p, tl } = await C.plan(true);
    const out = path.join(p.outDir, `${p.name}.mp4`);
    if (!existsSync(out)) throw new Error('nema izlaza; prvo render');
    say(check(p, tl, out).text);
  },

  async fx() {
    if (args[0]) {
      const pr = PRESETS[args[0]];
      if (!pr) throw new Error(`nema preseta ${args[0]}`);
      say(`${pr.name} (${pr.kind}${pr.cut ? ', na rezu' : ''}): ${pr.doc}`);
      for (const [k, v] of Object.entries(pr.params || {})) say(`  ${k.padEnd(9)} ${v}`);
      say(`  podrazumevano: ${JSON.stringify(pr.defaults || {})}`);
      say(`  sidra: "at": { "quote": "...", "edge": "start|end|middle", "offset": 0, "n": 1 } | { "cue": 3 } | { "t": 5.1 }; "until" isto ili "dur"`);
      return;
    }
    const groups = {};
    for (const p of Object.values(PRESETS)) (groups[p.cut ? 'tranzicije (na rezu)' : p.kind === 'audio' || p.kind === 'music' ? 'zvuk' : p.kind === 'freeze' || p.kind === 'append' ? 'vreme' : 'slojevi'] ||= []).push(p);
    for (const [g, ps] of Object.entries(groups)) { say(`${g}:`); for (const p of ps) say(`  ${p.name.padEnd(11)} ${p.doc}`); }
    say('\ndetalji: node rkv.mjs fx <ime>');
  },

  async try() {
    const fxFile = args[0];
    if (!fxFile) throw new Error('upotreba: try <efekat.json> (jedan efekat ili niz)');
    const fx = [].concat(readJson(path.resolve(fxFile)));
    const name = '_try';
    const dir = ensureDir(path.join(PROJ_DIR, name));
    const input = path.join(dir, 'ulaz.mp4');
    if (!existsSync(input)) makeTestClip(input, { dur: 6, cuts: [3] });
    writeJson(path.join(dir, 'edit.json'), { clip: name, input: 'ulaz.mp4', effects: fx.map((e) => ({ at: PRESETS[e.fx === 'transition' ? e.type : e.fx]?.cut ? { t: 3 } : { t: 0.5 }, ...e })) });
    args[0] = name;
    await C.preview();
  },

  async asset() {
    const A = await import('./lib/assets.mjs');
    const [sub, ...q] = args;
    if (sub === 'book' || sub === 'image') {
      const r = sub === 'book' ? await A.searchBook(q.join(' '), { author: flags.author }) : await A.searchImage(q.join(' '), { page: flags.page || 1 });
      r.cands.forEach((c, i) => say(`${String(i + 1).padStart(2)}. ${c.title}${c.author ? ` — ${c.author}` : ''}${c.year ? ` (${c.year})` : ''} · ${c.note || ''} · ${c.license}`));
      say(r.sheet ? `kandidati: assets/_kandidati.png · izaberi: node rkv.mjs asset get <broj> [ime]` : 'nista nije nadjeno');
    } else if (sub === 'sfx') {
      const r = await A.searchSfx(q.join(' '), { maxDur: Number(flags.max || 8) });
      r.cands.forEach((c, i) => say(`${String(i + 1).padStart(2)}. ${c.title} · ${c.dur ? c.dur.toFixed(1) + ' s' : '?'} · ${c.license} · ${c.provider} · ${c.tags.join(', ')}`));
      say(r.cands.length ? 'izaberi: node rkv.mjs asset get <broj> [ime]  (ili generisi: node rkv.mjs sfx-gen)' : 'nista nije nadjeno; probaj engleski upit ili sfx-gen');
    } else if (sub === 'get') {
      const r = await A.getCandidate(Number(q[0]), q[1]);
      say(`sacuvano: ${r.file} (${r.info}) · licenca: ${r.cand.license} · izvor upisan u assets/izvori.json`);
    } else if (sub === 'icon') {
      const r = await A.getIcon(q[0]); say(`sacuvano: ${r.file}`);
    } else if (sub === 'url') {
      const r = await A.getUrl(q[0], q[1]); say(`sacuvano: ${r.file} (licencu proveriti i upisati u assets/izvori.json)`);
    } else if (sub === 'list') {
      for (const x of A.listAssets()) say(`${x.file} · ${x.license} · ${x.title}`);
    } else {
      say('asset book "<naslov>" [--author ime]   omoti knjiga (Open Library)');
      say('asset image "<upit>" [--page 2]         slike sa slobodnom licencom (Openverse: Wikimedia, Flickr CC...)');
      say('asset sfx "<upit>" [--max 8]            zvucni efekti (Openverse: Freesound i dr.)');
      say('asset get <broj> [ime]                  skini kandidata iz poslednje pretrage');
      say('asset icon lucide:<ime> | tabler:<ime>  ikonica');
      say('asset url <url> [ime]                   bilo koji direktan link');
      say('asset list                              sve skinuto, sa licencama');
    }
  },

  async img() {
    // slike klipa (projekti/<klip>/assets) ili bilo koja fascikla/fajl
    const { scanDir } = await import('./lib/imgscan.mjs');
    const [target, one] = args;
    if (!target) throw new Error('upotreba: img <klip> [fajl] | img <putanja do fascikle ili slike>');
    let dir, cacheFile, sheetFile;
    const isClip = existsSync(path.join(PROJ_DIR, target)) || (existsSync(path.join(ROOT, target, 'assets')) && !path.isAbsolute(target));
    if (existsSync(target) && !isClip) {
      dir = path.resolve(target);
      const kes = ensureDir(path.join(ROOT, 'assets', '.kes'));
      cacheFile = path.join(kes, `slike-${Buffer.from(dir).toString('base64url').slice(-24)}.json`); sheetFile = path.join(ROOT, 'assets', '_slike.png');
    } else {
      const p = loadProject(target, { needInput: false });
      dir = existsSync(path.join(p.dir, 'assets')) ? path.join(p.dir, 'assets') : p.dir;
      cacheFile = p.scanFile; sheetFile = path.join(p.outDir, '_slike.png');
    }
    const t = Date.now();
    const r = await scanDir(one ? path.join(dir, one) : dir, { cacheFile, sheetFile });
    say(r.text);
    say(`(${r.results.length} slika, ${((Date.now() - t) / 1000).toFixed(1)} s; pregled: ${path.relative(ROOT, sheetFile).split(path.sep).join('/')})`);
  },

  async 'sfx-gen'() {
    const { RECIPES, generate } = await import('./lib/sfxgen.mjs');
    if (!args[0]) { for (const [k, r] of Object.entries(RECIPES)) say(`  ${k.padEnd(8)} ${r.doc}`); say('\nu edit.json: { "fx": "sfx", "gen": "whoosh", "opts": { "dur": 0.5 }, "vol": -12, "at": {...} }'); return; }
    const f = generate(args[0], args[1] ? JSON.parse(args[1]) : {});
    say(`generisano: ${path.relative(ROOT, f).replace(/\\/g, '/')}`);
  },

  async 'dev-testclip'() {
    const [name, caps] = args;
    const dir = ensureDir(path.join(PROJ_DIR, name));
    const dur = Number(flags.dur || 20);
    const cuts = String(flags.cuts || '6,13').split(',').map(Number);
    makeTestClip(path.join(dir, 'ulaz.mp4'), { dur, cuts });
    const edit = { clip: name, input: 'ulaz.mp4', effects: [] };
    if (caps) {
      const d = JSON.parse(readFileSync(caps, 'utf8'));
      d.cards = d.cards.filter((c) => c.end <= dur);
      writeFileSync(path.join(dir, 'titlovi.dpxproj'), JSON.stringify(d));
      edit.captions = 'titlovi.dpxproj';
    }
    if (!existsSync(path.join(dir, 'edit.json'))) writeJson(path.join(dir, 'edit.json'), edit);
    say(`test klip: projekti/${name}/ (${dur} s, rezovi ${cuts.join(', ')} s)`);
  },
};

/** Sinteticki klip kao izvoz iz DPX Captions: 1080x1920, 30 fps, H.264 + AAC, bt709. Scene se razlikuju (za rezove). */
function makeTestClip(file, { dur, cuts }) {
  const bounds = [0, ...cuts, dur];
  const srcs = ['testsrc2', 'smptehdbars', 'rgbtestsrc', 'testsrc'];
  const inputs = [], F = [];
  for (let k = 0; k < bounds.length - 1; k++) {
    const d = (bounds[k + 1] - bounds[k]).toFixed(3);
    inputs.push('-f', 'lavfi', '-i', `${srcs[k % srcs.length]}=s=1080x1920:r=30:d=${d}`);
    F.push(`[${k}:v]setsar=1,format=yuv420p[s${k}]`);
  }
  const n = bounds.length - 1;
  F.push(`${Array.from({ length: n }, (_, k) => `[s${k}]`).join('')}concat=n=${n}:v=1:a=0[v]`);
  inputs.push('-f', 'lavfi', '-i', `sine=f=220:r=48000:d=${dur}`);
  run('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...inputs, '-filter_complex', F.join(';'), '-map', '[v]', '-map', `${n}:a`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-shortest', file]);
}

const HELP = `Routine King Video · node rkv.mjs <komanda>
  new <ime> [video] [titlovi.dpxproj] [rezovi.edl]   napravi klip (kopira ulaze)
  captions <ime>          sazeti prepis + zona titlova (izlaz/_prepis.txt)
  analyze <ime>           lice i pokret u kadru (izlaz/_analiza.json) — za pos "auto"
  plan <ime>              sidra, rezovi, polozaji, lint (bez rendera)
  preview <ime> [--only N]  nacrt 540p + JEDNA slika izlaz/_pregled.png
  render <ime>            izvoz za objavu + provera kvaliteta (izlaz/izvestaj.txt)
  export <ime>            verzije za Instagram i TikTok (izlaz/<ime> - <platforma>.mp4)
  check <ime>             samo provera kvaliteta
  fx [ime]                presetovi / parametri jednog
  try <efekat.json>       brza proba efekta na test kadru (projekti/_try)
  img <klip> [fajl]       analiza slika iz assets/ klipa: format, lica, glavni deo, boje, isecanje (izlaz/_slike.png)
  asset ...               skidanje omota, slika, zvukova, ikonica (bez argumenata: pomoc)
  sfx-gen [ime] [opts]    generisani zvucni efekti (lista / napravi)`;

try {
  if (!cmd || !C[cmd]) say(HELP);
  else await C[cmd]();
} catch (e) {
  say(`✗ ${e.message}`);
  process.exitCode = 1;
}
