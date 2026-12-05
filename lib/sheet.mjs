// _pregled.png: JEDNA slika za Claude (spec 6.1): po efektu 3 kadra iz nacrta + vremenska linija.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { renderPng, esc } from './render.mjs';
import { run, ensureDir, fmtT, FPS } from './util.mjs';

const GAP = 8, HEAD = 46, FOOT = 24, PAD = 20;
let TW = 180, TH = 320, CELL_W = 3 * TW + 2 * GAP, COLS = 2;   // za mnogo efekata: 3 kolone (slika ostaje ~2.000 px visoka)
const COLORS = { overlay: '#DEAE45', xfade: '#5FA8D3', mask: '#5FA8D3', freeze: '#B07CC6', append: '#E4CF9F', audio: '#7BC67B' };

/** Vremena (s, u izlazu) za 3 kadra efekta. */
function sampleTimes(it) {
  const d = it.end - it.start;
  if (it.preset?.cut || it.kind === 'xfade' || it.kind === 'mask') return [it.start + d * 0.2, it.start + d * 0.5, it.start + d * 0.8];
  if (it.kind === 'audio') return [it.start];
  return [it.start + Math.min(0.45, d * 0.25), it.start + d * 0.55, Math.max(it.start, it.end - 0.12)];
}

export function makeSheet({ draft, items, duration, total, outFile, workDir, zone, face, window }) {
  const vis = items.filter((x) => !x.errors.length && x.kind !== 'audio' && x.kind !== 'music');
  if (vis.length > 8) { COLS = 3; TW = 150; TH = 267; } else { COLS = 2; TW = 180; TH = 320; }
  CELL_W = 3 * TW + 2 * GAP;
  const t0 = window ? window[0] : 0;
  const reqs = [];
  vis.forEach((it) => sampleTimes(it).forEach((t, k) => reqs.push({ it, k, f: Math.max(0, Math.round((t - t0) * FPS)) })));
  const uniq = [...new Set(reqs.map((r) => r.f))].sort((a, b) => a - b);
  ensureDir(workDir);
  for (const f of readdirSync(workDir)) if (f.startsWith('th_')) rmSync(path.join(workDir, f));
  if (uniq.length) {
    const sel = uniq.map((f) => `eq(n\\,${f})`).join('+');
    run('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-i', draft, '-vf', `select='${sel}',scale=${TW}:${TH}`, '-fps_mode', 'passthrough', path.join(workDir, 'th_%04d.png')]);
  }
  const thumbs = readdirSync(workDir).filter((f) => f.startsWith('th_')).sort();
  const byFrame = new Map(uniq.map((f, i) => [f, thumbs[i] ? path.join(workDir, thumbs[i]) : null]));

  const rows = Math.ceil(vis.length / COLS) || 1;
  const cellH = HEAD + TH + FOOT;
  const Wd = PAD * 2 + COLS * CELL_W + (COLS - 1) * 24;
  const tlH = 110;
  const Hd = PAD * 2 + rows * (cellH + 16) + tlH;
  const s = (v) => (TH / 1920) * v;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}"><rect width="100%" height="100%" fill="#1c1d21"/>`;
  vis.forEach((it, idx) => {
    const cx = PAD + (idx % COLS) * (CELL_W + 24), cy = PAD + Math.floor(idx / COLS) * (cellH + 16);
    const text = it.fx.text || it.fx.caption || (it.fx.items ? it.fx.items.map((x) => x.text).join(' · ') : '') || it.fx.type || '';
    svg += `<text x="${cx}" y="${cy + 20}" font-family="Inter" font-weight="500" font-size="19" fill="${COLORS[it.kind] || '#fff'}">${esc(`#${it.i} ${it.name}  ${fmtT(it.start)}–${fmtT(it.end)}${it.placement ? `  · ${it.placement.replace(' (pretpostavljen kadar)', ' *')}` : ''}`.slice(0, 52))}</text>`;
    svg += `<text x="${cx}" y="${cy + 40}" font-family="Inter" font-size="16" fill="#c9c9c9">${esc(String(text).slice(0, 60))}</text>`;
    const ts = sampleTimes(it);
    reqs.filter((r) => r.it === it).forEach((r, k) => {
      const x = cx + k * (TW + GAP), y = cy + HEAD;
      const file = byFrame.get(r.f);
      if (file) svg += `<image href="data:image/png;base64,${readFileSync(file).toString('base64')}" x="${x}" y="${y}" width="${TW}" height="${TH}"/>`;
      else svg += `<rect x="${x}" y="${y}" width="${TW}" height="${TH}" fill="#333"/>`;
      // vodilice: zona titlova (narandzasto), sigurna zona (plavo), lice (crveno)
      if (zone) svg += `<rect x="${x}" y="${y + s(zone.y0)}" width="${TW}" height="${s(zone.y1 - zone.y0)}" fill="none" stroke="#ff8a3d" stroke-width="1" stroke-dasharray="3 2"/>`;
      svg += `<rect x="${x + s(72)}" y="${y + s(220)}" width="${s(876)}" height="${s(1280)}" fill="none" stroke="#4aa3ff" stroke-width="0.8" stroke-dasharray="2 3" opacity="0.7"/>`;
      const fb = it.face || face;
      if (fb) svg += `<rect x="${x + s(fb.x)}" y="${y + s(fb.y)}" width="${s(fb.w)}" height="${s(fb.h)}" fill="none" stroke="#ff4d4d" stroke-width="1" opacity="0.8"/>`;
      svg += `<text x="${x + TW / 2}" y="${y + TH + 18}" font-family="Inter" font-size="15" fill="#9a9a9a" text-anchor="middle">${fmtT(ts[k])}</text>`;
    });
  });
  // vremenska linija
  const ty = Hd - PAD - tlH + 30, tx = PAD, tw = Wd - 2 * PAD;
  const X = (t) => tx + (t / total) * tw;
  svg += `<rect x="${tx}" y="${ty}" width="${tw}" height="36" rx="4" fill="#2b2d33"/>`;
  if (total > duration) svg += `<rect x="${X(duration)}" y="${ty}" width="${X(total) - X(duration)}" height="36" fill="#3a3320"/>`;
  for (let t = 0; t <= total; t += 5) svg += `<line x1="${X(t)}" y1="${ty + 36}" x2="${X(t)}" y2="${ty + 44}" stroke="#777"/><text x="${X(t)}" y="${ty + 62}" font-family="Inter" font-size="14" fill="#888" text-anchor="middle">${t}s</text>`;
  items.filter((x) => !x.errors.length && x.kind !== 'music').forEach((it) => {
    const x0 = X(it.start), x1 = Math.max(x0 + 3, X(it.end));
    const lane = it.kind === 'audio' ? 26 : it.preset?.cut || it.kind === 'xfade' || it.kind === 'mask' ? 2 : 13;
    svg += `<rect x="${x0}" y="${ty + lane}" width="${x1 - x0}" height="9" fill="${COLORS[it.kind] || '#fff'}"/>`;
    svg += `<text x="${x0}" y="${ty - 6}" font-family="Inter" font-size="13" fill="${COLORS[it.kind] || '#fff'}">${it.i}</text>`;
  });
  if (window) svg += `<rect x="${X(window[0])}" y="${ty - 2}" width="${X(window[1]) - X(window[0])}" height="40" fill="none" stroke="#fff" stroke-width="1.5"/>`;
  svg += `<text x="${tx}" y="${Hd - 8}" font-family="Inter" font-size="13" fill="#777">zuto: slojevi · plavo: tranzicije · zeleno: zvuk · ljubicasto: freeze · narandzasta isprekidana: zona titlova · crveno: lice · plava: sigurna zona</text>`;
  svg += '</svg>';
  writeFileSync(outFile, renderPng(svg).asPng());
  return { width: Wd, height: Hd, frames: uniq.length };
}
