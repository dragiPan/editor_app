// Titlovi kao mapa klipa: .dpxproj (glavni izvor, vremena po recima) ili SRT (rezerva).
import { readFileSync } from 'node:fs';
import { H, W, fmtT } from './util.mjs';

/** Vraca { source, words:[{text,start,end}], lines:[{i,start,end,text,w0,w1}], zone:{y0,y1}|null, warnings } */
export function loadCaptions(file) {
  if (!file) return { source: 'nema', words: [], lines: [], zone: null, warnings: ['Nema titlova (.dpxproj ni .srt): sidra po citatu ne rade, koristi "t".'] };
  if (/\.dpxproj$/i.test(file)) return fromDpx(file);
  if (/\.srt$/i.test(file)) return fromSrt(file);
  throw new Error(`Nepoznat format titlova: ${file}`);
}

/**
 * Izbaceni delovi klipa (edit.json "remove", vreme izvornog klipa): reci u izbacenom delu nestaju,
 * kasnije reci se pomeraju unazad. ranges: [{from, to}] sortirano, vec poravnato na frejmove.
 */
export function applyRemove(cap, ranges) {
  if (!ranges?.length) return cap;
  const shift = (t) => { let s = 0; for (const r of ranges) { if (t >= r.to) s += r.to - r.from; else if (t > r.from) s += t - r.from; } return t - s; };
  const words = cap.words
    .filter((w) => !ranges.some((r) => (w.start + w.end) / 2 > r.from && (w.start + w.end) / 2 < r.to))
    .map((w) => ({ ...w, start: shift(w.start), end: shift(w.end) }));
  return { ...cap, words, lines: groupLines(words), removed: ranges };
}

function fromDpx(file) {
  const d = JSON.parse(readFileSync(file, 'utf8'));
  const words = [];
  for (const c of d.cards || []) for (const line of c.lines || []) for (const w of line) {
    if (String(w.text).trim()) words.push({ text: String(w.text), start: Number(w.start), end: Number(w.end) });
  }
  words.sort((a, b) => a.start - b.start);
  // Zona titlova iz stila: centar (1 - y) * H, velicina slova TextSize * H, broj redova iz formatting.
  const st = d.style || {};
  const pos = st.TextPosition || [0.5, 0.2];
  const size = (st.TextSize || 0.06) * H;
  const nLines = Math.max(1, ...(d.cards || []).map((c) => (c.lines || []).length), Number(d.formatting?.line_count) || 1);
  const cy = (1 - pos[1]) * H;
  const half = (nLines * size * 1.25) / 2 + size * 0.5;
  const zone = { y0: Math.max(0, Math.round(cy - half)), y1: Math.min(H, Math.round(cy + half)), x0: 0, x1: W };
  return { source: 'dpxproj', words, lines: groupLines(words), zone, cards: (d.cards || []).length, warnings: [] };
}

function fromSrt(file) {
  const txt = readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r/g, '');
  const words = [];
  for (const block of txt.split(/\n\n+/)) {
    const m = block.match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)\n([\s\S]*)/);
    if (!m) continue;
    const t0 = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
    const t1 = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000;
    const ws = m[9].replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean);
    // Vreme reci srazmerno broju slova (procena, +/- 0,3 s).
    const total = ws.reduce((s, w) => s + w.length + 1, 0) || 1;
    let acc = 0;
    for (const w of ws) {
      const a = t0 + ((t1 - t0) * acc) / total; acc += w.length + 1;
      words.push({ text: w, start: a, end: t0 + ((t1 - t0) * acc) / total, estimated: true });
    }
  }
  return {
    source: 'srt', words, lines: groupLines(words), zone: { x0: 0, x1: W, y0: 1180, y1: 1500 },
    warnings: ['Titlovi iz SRT-a: vremena reci su procena (+/- 0,3 s), zona titlova je privremena (y 1180-1500).'],
  };
}

/** Spaja kratke DPX kartice u redove za citanje: prekid na pauzi > 0,6 s, na kraju recenice ili posle 12 reci. */
export function groupLines(words, { maxWords = 12, pause = 0.6 } = {}) {
  const lines = [];
  let cur = null;
  words.forEach((w, i) => {
    if (cur && (w.start - words[i - 1].end > pause || i - cur.w0 >= maxWords || /[.!?]$/.test(words[i - 1].text))) { lines.push(cur); cur = null; }
    if (!cur) cur = { w0: i, start: w.start };
    cur.w1 = i; cur.end = w.end;
  });
  if (cur) lines.push(cur);
  return lines.map((l, k) => ({ ...l, i: k + 1, text: words.slice(l.w0, l.w1 + 1).map((w) => w.text).join(' ') }));
}

/** Sazeti prepis za Claude (spec 2.3). */
export function transcriptText(cap, { duration } = {}) {
  const pad = String(cap.lines.length).length < 2 ? 2 : String(cap.lines.length).length;
  const out = cap.lines.map((l) => `[${String(l.i).padStart(pad, '0')}] ${fmtT(l.start)}-${fmtT(l.end)} ${l.text}`);
  out.push('');
  out.push(`izvor: ${cap.source}${cap.cards ? ` (${cap.cards} kartica)` : ''} · reci: ${cap.words.length}${duration ? ` · trajanje klipa ${fmtT(duration)}` : ''}`);
  if (cap.zone) out.push(`zona titlova: y ${cap.zone.y0}-${cap.zone.y1} (tu ne ide nista)`);
  for (const w of cap.warnings) out.push(`⚠ ${w}`);
  return out.join('\n');
}
