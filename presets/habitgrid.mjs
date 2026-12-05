// Kalendar navika bez zbunjujucih brojeva: svaka kockica je nedelja (ili dan), tackice u njoj su treninzi.
//   grid: redovi [{ label, weeks: [broj treninga po nedelji ...] }] se popunjavaju redom (beats po redu), kruna na kraju reda crownRow.
//   week: 7 dana (P U S C P S N); beat 0 = ishrana svaki dan, beat 1 = treninzi (days), beat 2 = istaknut ponedeljak.
import { C } from '../lib/brand.mjs';
import { textEl, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeOutBack, blurFilter } from '../lib/motion.mjs';
import { iconC, crownUp } from '../lib/figure.mjs';

const LBL = 28;
const RED = '#D9534F';   // jedini izuzetak od palete: vlasnik trazi crveno precrtavanje (propustene nedelje)
const label = (s, x, y, op = 1, fill = C['gold-light']) => textEl(String(s).toUpperCase(), { x, y: y + capHeight('body', LBL), size: LBL, kind: 'body', fill, anchor: 'start', letterSpacing: 0.08, opacity: r2(op) });

export default {
  name: 'habitgrid',
  kind: 'overlay',
  doc: 'Kalendar navika: kockice = nedelje (ili dani), tackice = treninzi; redovi se popunjavaju na beats, kruna na kraju pobednickog reda. mode week: nedelja od ponedeljka.',
  params: {
    mode: 'grid (podrazumevano) | week', strikeRow: 'grid: indeks reda ciji se prazni kvadratici precrtaju crveno (na beat posle redova)', title: 'oznaka gore levo', rows: 'grid: [{ label, weeks: [0-4, ...] }]', crownRow: 'grid: indeks reda sa krunom',
    days: 'week: indeksi dana sa treningom (podrazumevano 0-4)', startLabel: 'week: natpis za ponedeljak', beats: 'sidra (vidi mode)', pos: 'auto | broj (y centra)', dur: 's',
  },
  defaults: { mode: 'grid', pos: 'auto', dur: 4, scale: 1 },
  autoOrder: ['ispod lica', 'iznad glave', 'iznad titlova'],
  shrink: (fx) => (fx.scale > 0.64 ? { ...fx, scale: +(fx.scale - 0.04).toFixed(2) } : null),
  build(fx) {
    const k = fx.scale || 1, w = 816, x = 132;
    const h = Math.round((fx.mode === 'week' ? 250 : 340) * k);
    const cy = typeof fx.pos === 'number' ? fx.pos : 1230, y = cy - h / 2, id = 'hg' + Math.round(cy);
    const B = (i, d) => (fx._beats && fx._beats[i] != null ? fx._beats[i] : d);
    return {
      posY: cy,
      boxes: [{ label: 'kalendar', text: true, x, y, w, h }],
      texts: [...(fx.title ? [{ role: 'label', text: fx.title }] : []), ...((fx.rows || []).map((r) => ({ role: 'item', text: r.label })))],
      frame(t, dur) {
        const kIn = easeOutSmooth(t / 0.45), kOut = easeIn(clamp01((t - (dur - 0.3)) / 0.3));
        const a = Math.min(1, t / 0.12) * (1 - kOut);
        if (a <= 0) return '';
        const pw = w * (0.2 + 0.8 * kIn), ph = h * (0.55 + 0.45 * kIn), px = 540 - pw / 2, py = cy - ph / 2;
        let s = `<defs><filter id="${id}sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#000" flood-opacity="0.32"/></filter></defs>`;
        s += `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(Math.min(36, ph / 2))}" fill="${C.navy}" opacity="0.86" filter="url(#${id}sh)"/>`;
        const ca = clamp01((t - 0.18) / 0.3) * (1 - kOut);
        let c = '';
        if (fx.title) c += label(fx.title, x + 40 * k, y + 32 * k);
        if (fx.mode === 'week') c += week(t, fx, { x, y, w, h, k }, B);
        else c += grid(t, fx, { x, y, w, h, k }, B);
        s += `<g opacity="${r2(ca)}">${c}</g>`;
        const bf = blurFilter(id + 'b', kOut * 8, kOut * 8);
        return `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(a)}"${bf.attr}>${s}</g>`;
      },
    };
  },
};

function dotsIn(cx, cyy, n, cell, k, op) {
  const pos = { 1: [[0, 0]], 2: [[-1, 0], [1, 0]], 3: [[-1, -1], [1, -1], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] }[n] || [];
  const d = cell * 0.22;
  return pos.map(([u, v]) => `<circle cx="${r2(cx + u * d)}" cy="${r2(cyy + v * d)}" r="${r2(cell * 0.11 * k)}" fill="${C.gold}" opacity="${r2(op)}"/>`).join('');
}

function grid(t, fx, G, B) {
  const rows = fx.rows || [];
  const n = 16, cell = 38 * G.k, gap = 8 * G.k, mg = 20 * G.k;
  const rowW = n * cell + (n - 4) * gap + 3 * mg;
  const x0 = 540 - rowW / 2;
  let s = '';
  rows.forEach((r, ri) => {
    const t0 = B(ri, 0.4 + ri * 2), sweep = 2.2;
    const top = G.y + 128 * G.k + ri * 112 * G.k;
    s += label(r.label, x0, top - 40 * G.k, clamp01((t - t0 + 0.3) / 0.3), C.cream);
    for (let i = 0; i < n; i++) {
      const cx = x0 + i * (cell + gap) + Math.floor(i / 4) * (mg - gap) + cell / 2, cyy = top + cell / 2;
      const ti = t0 + (i / n) * sweep;
      const k = easeOutBack(clamp01((t - ti) / 0.3), 1.6);
      const v = r.weeks[i] || 0;
      const base = clamp01((t - t0 + 0.4) / 0.4);
      s += `<rect x="${r2(cx - cell / 2)}" y="${r2(cyy - cell / 2)}" width="${r2(cell)}" height="${r2(cell)}" rx="${r2(cell * 0.24)}" fill="${v && k > 0 ? C['navy-light'] : 'none'}" stroke="${C['gold-light']}" stroke-width="${r2(2.5 * G.k)}" opacity="${r2(v ? 0.35 + 0.65 * clamp01(k) : 0.28 * base)}"/>`;
      if (v && k > 0) s += `<g transform="translate(${r2(cx)} ${r2(cyy)}) scale(${r2(k)}) translate(${r2(-cx)} ${r2(-cyy)})">${dotsIn(cx, cyy, v, cell, 1, 1)}</g>`;
    }
  });
  // crveno precrtavanje praznih nedelja u redu strikeRow (vlasnik trazi crveno: „propusteno“)
  if (fx.strikeRow != null) {
    const r = rows[fx.strikeRow], ts = B(rows.length, 99);
    const top = G.y + 128 * G.k + fx.strikeRow * 112 * G.k;
    let j = 0;
    for (let i = 0; i < n; i++) {
      if ((r.weeks[i] || 0) > 0) continue;
      const u = easeOutSmooth(clamp01((t - ts - j * 0.045) / 0.22)); j++;
      if (u <= 0) continue;
      const cx = x0 + i * (cell + gap) + Math.floor(i / 4) * (mg - gap) + cell / 2, cyy = top + cell / 2, h2 = cell * 0.42;
      const a1 = [cx - h2, cyy - h2], a2 = [cx - h2 + 2 * h2 * Math.min(1, u * 2), cyy - h2 + 2 * h2 * Math.min(1, u * 2)];
      const u2 = clamp01(u * 2 - 1), b1 = [cx + h2, cyy - h2], b2 = [cx + h2 - 2 * h2 * u2, cyy - h2 + 2 * h2 * u2];
      s += `<path d="M${r2(a1[0])} ${r2(a1[1])}L${r2(a2[0])} ${r2(a2[1])}${u2 > 0 ? `M${r2(b1[0])} ${r2(b1[1])}L${r2(b2[0])} ${r2(b2[1])}` : ''}" stroke="${RED}" stroke-width="${r2(5 * G.k)}" stroke-linecap="round" fill="none"/>`;
    }
  }
  // kruna na kraju pobednickog reda
  if (fx.crownRow != null) {
    const tc = B(rows.length, 99);
    const ck = clamp01((t - tc) / 0.4);
    if (ck > 0) {
      const top = G.y + 128 * G.k + fx.crownRow * 112 * G.k;
      const cx = x0 + rowW + 0 * G.k - cell / 2;
      s += crownUp(cx, top - 34 * G.k - (1 - easeOutSmooth(ck)) * 26 * G.k, 54 * G.k, { opacity: ck });
    }
  }
  return s;
}

function week(t, fx, G, B) {
  const D = ['P', 'U', 'S', 'Č', 'P', 'S', 'N'];
  const days = fx.days || [0, 1, 2, 3, 4];
  const cw = 92 * G.k, ch = 150 * G.k, gap = 12 * G.k;
  const x0 = 540 - (7 * cw + 6 * gap) / 2, top = G.y + 74 * G.k;
  const tE = B(0, 0.5), tT = B(1, 1.6), tM = B(2, 2.8);
  let s = '';
  for (let i = 0; i < 7; i++) {
    const x = x0 + i * (cw + gap), cx = x + cw / 2;
    const k = easeOutSmooth(clamp01((t - 0.2 - i * 0.05) / 0.35));
    if (k <= 0) continue;
    const mon = i === 0 ? easeOutSmooth(clamp01((t - tM) / 0.35)) : 0;
    s += `<rect x="${r2(x)}" y="${r2(top + (1 - k) * 20)}" width="${r2(cw)}" height="${r2(ch)}" rx="${r2(20 * G.k)}" fill="${mon > 0 ? C.gold : C['navy-light']}" fill-opacity="${r2(mon > 0 ? 0.18 + 0.0 * mon : 0.9)}" stroke="${mon > 0 ? C.gold : 'none'}" stroke-width="${r2(5 * G.k * mon)}" opacity="${r2(k)}"/>`;
    s += textEl(D[i], { x: cx, y: top + 40 * G.k, size: Math.round(32 * G.k), kind: 'body', fill: C.cream, opacity: r2(k) });
    const ek = easeOutBack(clamp01((t - tE - i * 0.06) / 0.35), 1.6);
    if (ek > 0) s += iconC('utensils', cx, top + 80 * G.k, 38 * G.k, { px: 5 * G.k, scale: ek });
    const di = days.indexOf(i);
    if (di >= 0) { const dk = easeOutBack(clamp01((t - tT - di * 0.09) / 0.35), 1.6); if (dk > 0) s += iconC('dumbbell', cx, top + 122 * G.k, 40 * G.k, { px: 5 * G.k, scale: dk }); }
  }
  // "Od ponedeljka" cip iznad ponedeljka
  const mk = easeOutBack(clamp01((t - tM - 0.1) / 0.4), 1.5);
  if (mk > 0 && fx.startLabel !== false) {
    const tx = fx.startLabel || 'Od ponedeljka', cs = Math.round(30 * G.k), cwid = 250 * G.k, chH = 52 * G.k;
    const chx = x0 + cw / 2 + 80 * G.k, chy = G.y + 36 * G.k;
    s += `<g transform="translate(${r2(chx)} ${r2(chy)}) scale(${r2(mk)}) translate(${r2(-chx)} ${r2(-chy)})"><rect x="${r2(chx - cwid / 2)}" y="${r2(chy - chH / 2)}" width="${r2(cwid)}" height="${r2(chH)}" rx="${r2(chH / 2)}" fill="${C.gold}"/>${textEl(tx, { x: chx, y: chy + capHeight('body', cs) / 2, size: cs, kind: 'body', fill: C.navy })}</g>`;
  }
  return s;
}
