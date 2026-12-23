// Plan: resava sidra, rezove i polozaje (auto oko lica), pa proverava brend pravila (lint).
import { presetFor } from '../presets/index.mjs';
import { resolveAnchor, buildIndex } from './anchors.mjs';
import { loadCuts, findCut } from './cuts.mjs';
import { faceIn } from './analyze.mjs';
import { generate, peakTime } from './sfxgen.mjs';
import { renderFrame } from './layers.mjs';
import { C } from './brand.mjs';
import { FPS, SAFE, fmtT, probe } from './util.mjs';

const overlaps = (a, b) => a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const bboxOf = (boxes) => {
  const bs = boxes.filter((b) => !b.dim && b.label !== 'pozadina');
  if (!bs.length) return null;
  const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
  return { x: x0, y: y0, w: Math.max(...bs.map((b) => b.x + b.w)) - x0, h: Math.max(...bs.map((b) => b.y + b.h)) - y0 };
};
const shiftPos = (posY, dy) => Math.round(posY + dy);
// Kadar vlasnika: talking head u sredini, do struka, u donje 3/4; pretpostavka kad analiza nema lice.
const ASSUMED_FACE = { x: 390, y: 500, w: 300, h: 380 };

export function resolveTimeline(project, cap) {
  const info = project.info;
  const dur = info.duration;
  const index = buildIndex(cap.words);
  let cuts = null;
  const ctxBase = { zone: cap.zone, resolveSrc: project.resolveSrc, analysis: project.analysis, prepareImage: project.prepareImage, imageScan: project.imageScan };
  const items = [];
  const effects = project.edit.effects || [];

  effects.forEach((raw, k) => {
    const it = { i: k + 1, raw, warnings: [], errors: [] };
    items.push(it);
    let preset;
    try { preset = presetFor(raw); } catch (e) { it.errors.push(e.message); return; }
    it.preset = preset; it.kind = preset.kind; it.name = preset.name;
    const fx = { ...preset.defaults, ...raw };
    it.fx = fx;
    const quoteOf = (a) => (a && typeof a === 'object' ? a.quote || (a.cue != null ? `[${a.cue}]` : a.t != null ? `t=${a.t}` : '') : a != null ? `t=${a}` : '');
    it.quote = quoteOf(raw.at);

    if (preset.kind === 'append') {
      it.start = dur; it.end = dur + Number(fx.dur); it.conf = 1; it.how = 'kraj';
    } else if (preset.kind === 'music') {
      try { project.resolveSrc(fx.src); } catch (e) { it.errors.push(e.message); return; }
      const a = raw.at ? resolveAnchor(raw.at, cap, { duration: dur, index }) : { t: 0 };
      const u = raw.until ? resolveAnchor(raw.until, cap, { duration: dur, index }) : { t: null };
      if (a.err || u.err) { it.errors.push(a.err || u.err); return; }
      it.start = a.t; it.end = u.t; it.conf = 1; it.how = `muzika ${fx.vol} dB, duck ${fx.duck}`;
    } else {
      const a = resolveAnchor(raw.at ?? (preset.kind === 'audio' ? undefined : { t: 0 }), cap, { duration: dur, index });
      if (a.err) { it.errors.push(a.err + (a.cands?.length ? ` · kandidati: ${a.cands.filter(Boolean).map((c) => `[${String(c).padStart(2, '0')}]`).join(' ')}` : '')); it.conf = a.conf ?? 0; return; }
      it.conf = a.conf; it.how = a.how; if (a.warn) it.warnings.push(a.warn);
      let t = a.t;
      if (preset.cut) {
        cuts = cuts || loadCuts(project);
        const c = findCut(t, cuts);
        if (c.err) { it.errors.push(c.err + (c.cands?.length ? ` · najblizi: ${c.cands.join(', ')}` : '')); return; }
        it.cutAt = c.t; it.how += ` · rez ${c.how} ${c.t.toFixed(2)}s`;
        const n = Math.max(2, Math.round(Number(fx.frames) / 2) * 2);
        it.frames = n;
        it.sf = Math.round(c.t * FPS) - n / 2; it.ef = it.sf + n;
        it.start = it.sf / FPS; it.end = it.ef / FPS;
      } else if (preset.kind === 'audio') {
        let file;
        try { file = fx.gen ? generate(fx.gen, fx.opts || {}) : project.resolveSrc(fx.src); } catch (e) { it.errors.push(e.message); return; }
        const pk = peakTime(file);
        const shift = fx.align === 'peak' ? -pk.peak : 0;
        it.start = Math.max(0, t + shift + Number(fx.offset || 0));
        it.end = it.start + (fx.trim ? Math.min(Number(fx.trim), pk.dur) : pk.dur);
        it.how += ` · ${pk.dur.toFixed(1)} s, vrh ${pk.peak.toFixed(2)} s${shift ? ' (poravnat)' : ''}`;
      } else {
        it.start = t;
        if (raw.until) {
          const u = resolveAnchor(raw.until, cap, { duration: dur, index });
          if (u.err) { it.errors.push('until: ' + u.err); return; }
          it.end = u.t; if (u.warn) it.warnings.push('until: ' + u.warn);
        } else it.end = t + Number(fx.dur);
        if (it.end > dur) { it.warnings.push(`skraceno na kraj klipa (${fmtT(dur)})`); it.end = dur; }
        if (it.end - it.start < 0.3) { it.errors.push('trajanje krace od 0,3 s'); return; }
      }
    }
    if (preset.kind === 'punch') it.useClean = fx.clean !== false && !!project.clean;
    if (preset.kind === 'music') { it.sf = Math.round(it.start * FPS); it.ef = it.end != null ? Math.round(it.end * FPS) : null; return; }
    if (it.sf == null) { it.sf = Math.round(it.start * FPS); it.ef = Math.max(it.sf + 1, Math.round(it.end * FPS)); }
    if (preset.kind === 'broll') {
      try { it.srcFile = project.resolveSrc(fx.src); } catch (e) { it.errors.push(e.message); return; }
      try {
        const vd = probe(it.srcFile).duration;
        if (vd && Number(fx.ss || 0) + (it.end - it.start) > vd + 0.05) it.warnings.push(`b-roll traje ${vd.toFixed(2)} s od ss ${fx.ss || 0}: poslednji kadar stoji ${(Number(fx.ss || 0) + it.end - it.start - vd).toFixed(2)} s`);
      } catch { /* bez probe */ }
      it.zone = cap.zone;
      if (Array.isArray(fx.box)) {
        // mini klip u okviru: isto kao slika, ne sme preko lica ni titlova
        const [bx, by, bw, bh] = fx.box.map(Number), b = { x: bx, y: by, w: bw, h: bh };
        it.placement = `okvir ${bw}×${bh} na ${bx},${by}`;
        const face = faceIn(project.analysis, it.start, it.end);
        if (face && !fx.allowFace && overlaps(b, face)) it.errors.push(`mini klip prekriva lice (lice x ${face.x}-${face.x + face.w}, y ${face.y}-${face.y + face.h})`);
        if (cap.zone && overlaps(b, { x: 0, y: cap.zone.y0, w: 1080, h: cap.zone.y1 - cap.zone.y0 })) it.errors.push(`mini klip zalazi u zonu titlova (y ${cap.zone.y0}-${cap.zone.y1})`);
      } else {
        it.placement = fx.keepCaptions === false ? 'ceo kadar' : project.clean && cap.zone ? 'ceo kadar · titlovi ostaju' : 'ceo kadar';
        if (fx.keepCaptions !== false && !project.clean) it.warnings.push('keepCaptions: nema „clean“ izvoza, titlovi ce biti prekriveni');
      }
    }

    // stavke liste: sopstvena sidra -> lokalna vremena
    const localT = (a, what) => { const r = resolveAnchor(a, cap, { duration: dur, index }); if (r.err) { it.errors.push(`${what}: ${r.err}`); return null; } if (r.warn) it.warnings.push(`${what}: ${r.warn}`); return Math.max(0, r.t - it.start); };
    if (preset.name === 'meter' && Array.isArray(fx.steps)) fx._steps = fx.steps.map((s, j) => ({ t: s.at ? localT(s.at, `korak ${j + 1}`) ?? 0 : s.t ?? 0, v: Number(s.value) }));
    // beats: opsti niz sidara (scene sa likom, kinetic...) -> lokalna vremena u fx._beats
    if (Array.isArray(raw.beats)) fx._beats = raw.beats.map((b, j) => (b && typeof b === 'object' ? localT(b, `beat ${j + 1}`) : null));
    if (preset.name === 'steps' && raw.crownAt) fx._crownT = localT(raw.crownAt, 'crownAt') ?? undefined;
    if (Array.isArray(fx.items) && ['list', 'stack', 'steps', 'ranklist'].includes(preset.name)) {
      fx._itemTimes = (fx.items || []).map((x, j) => {
        if (!x.at) return 0.2 + j * 0.6;
        const r = resolveAnchor(x.at, cap, { duration: dur, index });
        if (r.err) { it.errors.push(`stavka ${j + 1}: ${r.err}`); return 0; }
        if (r.warn) it.warnings.push(`stavka ${j + 1}: ${r.warn}`);
        return Math.max(0, r.t - it.start);
      });
    }

    if (preset.name === 'beforeafter' && raw.afterAt) {
      const r = resolveAnchor(raw.afterAt, cap, { duration: dur, index });
      if (r.err) it.errors.push('afterAt: ' + r.err); else fx._afterT = Math.max(0.2, r.t - it.start);
    }

    // raspored + lint za vizuelne slojeve
    if (preset.build && (preset.kind === 'overlay' || preset.kind === 'append')) {
      const face = preset.kind === 'append' ? null : faceIn(project.analysis, it.start, it.end);
      it.face = face;
      const ctx = { ...ctxBase, face, start: it.start, end: it.end };
      try {
        let built = preset.build(fx, ctx);
        if (fx.pos === 'auto' && fx.allowFace) { built = preset.build({ ...fx, pos: 'center' }, ctx); it.placement = 'centar (allowFace: namerno preko lica)'; }
        else if (fx.pos === 'auto' && built.posY != null) {
          let placed = autoPlace(built, face || ASSUMED_FACE, cap.zone, preset.autoOrder);
          // element koji ne staje pored lica se smanjuje (preset.shrink) dok ne stane
          let fx2 = fx;
          let steps = 0;
          while (placed.bad && preset.shrink) {
            const nf = preset.shrink(fx2); if (!nf) break;
            fx2 = nf; steps++;
            built = preset.build(fx2, ctx);
            placed = autoPlace(built, face || ASSUMED_FACE, cap.zone, preset.autoOrder);
          }
          if (steps) { it.fx = fx2; placed.how += ` (smanjeno ${steps}×)`; }
          if (steps >= 5) it.warnings.push(`jako smanjeno da ne prekrije lice; za vecu sliku koristi "allowFace": true (cutaway) ili kraci tekst`);
          if (placed.dy) { built = preset.build({ ...fx2, pos: shiftPos(built.posY, placed.dy) }, ctx); it.fx = { ...fx2, pos: shiftPos(built.posY, 0) }; }
          it.placement = placed.how + (face ? '' : ' (pretpostavljen kadar)');
          if (!project.analysis) it.warnings.push('pos auto bez analize kadra: pokreni "analyze" da raspored izbegne lice');
        }
        it.built = built;
        if (built.warn) it.warnings.push(built.warn);
        // cist snimak (bez titlova) ispod efekta: kad efekat pokriva ceo kadar ili zonu titlova (ili fx.clean)
        const zoneBox = cap.zone ? { x: 0, y: cap.zone.y0, w: 1080, h: cap.zone.y1 - cap.zone.y0 } : null;
        const covers = (built.boxes || []).some((b) => b.label === 'pozadina' || b.dim || (zoneBox && overlaps(b, zoneBox)));
        const wantClean = fx.clean ?? (preset.kind === 'overlay' && covers);
        if (wantClean && project.clean) { it.useClean = true; it.placement = (it.placement ? it.placement + ' · ' : '') + 'cist snimak (bez titlova)'; }
        else if (fx.clean && !project.clean) it.warnings.push('clean: nema izvoza bez titlova u klipu ("clean" u edit.json)');
        lint(it, built, cap, face);
      } catch (e) { it.errors.push(e.message); }
    }
  });

  globalChecks(items, dur);
  return { items, duration: dur, totalDuration: dur + items.filter((x) => x.kind === 'append' && !x.errors.length).reduce((s, x) => s + (x.end - x.start), 0) };
}

/** Polozaj elementa: prvo slobodna zona iznad glave, pa izmedju lica i titlova; nikad preko lica. */
function autoPlace(built, face, zone, order) {
  const bb = bboxOf(built.boxes);
  if (!bb) return { dy: 0, how: 'bez promene' };
  const top = SAFE.y0 + 10;
  const bottomLimit = (zone?.y0 ?? 1500) - 40;
  const faceTop = face ? face.y : 560;
  const faceBot = face ? face.y + face.h : 900;
  const cands = [];
  // 1) iznad glave
  if (bb.h <= faceTop - 24 - top) cands.push({ y: top + (faceTop - 24 - top - bb.h) / 2, how: 'iznad glave' });
  // 2) ispod lica (grudi), iznad titlova
  if (bb.h <= bottomLimit - (faceBot + 24)) cands.push({ y: faceBot + 24 + (bottomLimit - faceBot - 24 - bb.h) / 2, how: 'ispod lica' });
  // 3) iznad titlova (prekriva telo, ne lice)
  cands.push({ y: bottomLimit - bb.h, how: 'iznad titlova' });
  if (order) cands.sort((a, b) => (order.indexOf(a.how) + 99) % 99 - (order.indexOf(b.how) + 99) % 99);
  const ok = cands.find((c) => !overlaps({ ...bb, y: c.y }, face));
  const c = ok || cands[0];
  return { dy: Math.round(c.y - bb.y), how: ok ? c.how : `${c.how} (⚠ dodiruje lice)`, bad: !ok };
}

const CYR = /[Ѐ-ӿ]/;
function lint(it, built, cap, face) {
  const E = (m) => it.errors.push(m), Wn = (m) => it.warnings.push(m);
  for (const t of built.texts || []) {
    if (CYR.test(t.text)) E(`cirilica u tekstu "${t.text}"`);
    const words = String(t.text).trim().split(/\s+/).length;
    if (t.role === 'title' && words > 6) Wn(`naslov ima ${words} reci (preporuka do 6)`);
    if (t.role === 'title' && t.ok === false) Wn('naslov ne staje u 2 reda ni na 88 px; skrati');
    if ((t.role === 'label') && words > 3) Wn(`oznaka ima ${words} reci (preporuka do 3)`);
    if (t.role !== 'label' && /[A-ZČĆŠŽĐ]{4,}/.test(t.text) && t.text === t.text.toUpperCase()) Wn(`SVA VELIKA SLOVA u "${t.text}" (naslovi u recenicnom obliku)`);
    if (/"/.test(t.text)) Wn(`koristi srpske navodnike „ovako“ u "${t.text}"`);
    if (/\d\.\d(?!\d\d)/.test(t.text)) Wn(`decimalni zarez, ne tacka: "${t.text}"`);
    if (['title', 'keyword'].includes(t.role)) {
      const need = 1.2 + 0.3 * words;
      if (it.end - it.start < need - 0.05) Wn(`tekst je na ekranu ${(it.end - it.start).toFixed(1)} s; za ${words} reci treba bar ${need.toFixed(1)} s`);
    }
  }
  for (const b of built.boxes || []) {
    if (b.text && (b.x < SAFE.x0 - 1 || b.x + b.w > SAFE.x1 + 1 || b.y < SAFE.y0 - 1 || b.y + b.h > SAFE.y1 + 1)) Wn(`${b.label} izlazi iz sigurne zone (x ${Math.round(b.x)}-${Math.round(b.x + b.w)}, y ${Math.round(b.y)}-${Math.round(b.y + b.h)})`);
    if (cap.zone && !it.useClean && !b.dim && b.label !== 'pozadina' && overlaps(b, { x: 0, y: cap.zone.y0, w: 1080, h: cap.zone.y1 - cap.zone.y0 })) E(`${b.label} zalazi u zonu titlova (y ${cap.zone.y0}-${cap.zone.y1})`);
    if (b.label === 'pozadina' && !it.useClean && cap.words.some((w) => w.end > it.start && w.start < it.end)) E('bg "full" preko titlova: koristi band ili card');
    if (face && !it.fx.allowFace && b.label !== 'traka' && b.label !== 'pozadina' && !b.dim && overlaps(b, face)) E(`${b.label} prekriva lice (lice x ${face.x}-${face.x + face.w}, y ${face.y}-${face.y + face.h})`);
  }
  if (built.boxes?.some((b) => b.label === 'traka') && face && overlaps(built.boxes.find((b) => b.label === 'traka'), face)) E('traka naslova prelazi preko lica');
  // udeo zlatne u kadru (najvise 10%)
  try {
    const d = it.end - it.start;
    const img = renderFrame(built.frame(Math.min(d / 2, 1.2), d));
    const px = img.pixels; let gold = 0;
    for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 128 && Math.abs(px[i] - 0xde) < 24 && Math.abs(px[i + 1] - 0xae) < 24 && Math.abs(px[i + 2] - 0x45) < 30) gold++;
    const ratio = gold / (px.length / 16);
    it.gold = ratio;
    if (ratio > 0.1) E(`zlatna pokriva ${(ratio * 100).toFixed(0)}% kadra (najvise 10%)`);
  } catch (e) { Wn('provera zlatne nije uspela: ' + e.message); }
  void C;
}

function globalChecks(items, dur) {
  const ok = items.filter((x) => !x.errors.length && x.sf != null);
  const base = ok.filter((x) => ['xfade', 'mask', 'freeze'].includes(x.kind)).sort((a, b) => a.sf - b.sf);
  for (let k = 1; k < base.length; k++) if (base[k].sf < base[k - 1].ef) base[k].errors.push(`preklapa se sa #${base[k - 1].i} (${base[k - 1].name})`);
  const whips = ok.filter((x) => x.name === 'whip');
  if (whips.length > 1) whips.slice(1).forEach((x) => x.warnings.push('vise od jednog whip-a u klipu'));
  const appends = items.filter((x) => x.kind === 'append');
  if (appends.length > 1) appends.slice(1).forEach((x) => x.errors.push('samo jedan endcard po klipu'));
  const vis = ok.filter((x) => x.kind === 'overlay' && !x.preset.cut);
  for (const x of vis) {
    const n = vis.filter((y) => y !== x && y.start < x.end && y.end > x.start).length + 1;
    if (n > 2 && !x.warnings.some((w) => w.startsWith('vise od 2'))) x.warnings.push(`vise od 2 elementa istovremeno (${n})`);
  }
  const total = dur + items.filter((x) => x.kind === 'append' && !x.errors.length).reduce((s, x) => s + (x.end - x.start), 0);
  for (const x of ok) if (x.kind !== 'append' && x.kind !== 'music' && x.ef / FPS > (x.kind === 'audio' ? total : dur) + 0.01) x.errors.push('izlazi posle kraja klipa');
}

/** Tabela plana (spec 2.6). */
export function planText(tl, cap, project) {
  const L = [];
  L.push(`klip: ${project.name} · ${project.info.width}×${project.info.height} · ${project.info.fps.toFixed(2)} fps · ${fmtT(tl.duration)}${tl.totalDuration !== tl.duration ? ` (+ endcard = ${fmtT(tl.totalDuration)})` : ''}`);
  L.push(`titlovi: ${cap.source}${cap.zone ? ` · zona y ${cap.zone.y0}-${cap.zone.y1}` : ''} · analiza kadra: ${project.analysis ? 'da' : 'NE (node rkv.mjs analyze)'}`);
  L.push('');
  L.push('#   efekat        od       do       citat                         pogodak              pouzd.');
  for (const it of tl.items) {
    const name = (it.name || it.raw.fx || '?') + (it.kind === 'xfade' || it.kind === 'mask' || it.preset?.cut ? '' : '');
    const st = it.errors.length ? '✗' : it.warnings.length ? '⚠' : '✓';
    const q = (it.quote ? `"${it.quote}"` : '').slice(0, 29).padEnd(29);
    L.push(`${String(it.i).padEnd(3)} ${name.padEnd(13)} ${fmtT(it.start).padEnd(8)} ${(it.end == null ? 'kraj' : fmtT(it.end)).padEnd(8)} ${q} ${(it.how || '—').slice(0, 20).padEnd(20)} ${it.conf != null ? it.conf.toFixed(2).replace('.', ',') : '  — '} ${st}${it.placement ? ` · ${it.placement}` : ''}`);
    for (const e of it.errors) L.push(`      ✗ ${e}`);
    for (const w of it.warnings) L.push(`      ⚠ ${w}`);
  }
  const ne = tl.items.reduce((s, x) => s + x.errors.length, 0), nw = tl.items.reduce((s, x) => s + x.warnings.length, 0);
  L.push('');
  L.push(ne ? `GRESKE: ${ne} — render nece krenuti dok se ne rese.` : `spremno za render${nw ? ` (${nw} upozorenja)` : ''}.`);
  return { text: L.join('\n'), errors: ne, warnings: nw };
}
