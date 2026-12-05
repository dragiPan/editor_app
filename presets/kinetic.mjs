// Kineticki tekst: reci iskacu jedna po jedna (blagi "back" + zamucenje u pokretu), navy pilula raste zajedno sa njima.
// *rec* = istaknuta (zlatna). Redovi odvojeni sa | mogu da ulaze na svoj beat (beats). Opciono uspravna kruna iznad.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeOutBack, blurFilter } from '../lib/motion.mjs';
import { crownCentered, crownResting } from '../lib/brand.mjs';

const parse = (text) => String(text).split('|').map((line) => line.trim().split(/\s+/).map((w) => {
  const acc = /^\*.*\*[.,!?]?$/.test(w);
  return { w: w.replace(/\*/g, ''), acc };
}));

export default {
  name: 'kinetic',
  kind: 'overlay',
  doc: 'Kineticki tekst: reci iskacu jedna po jedna, navy pilula raste sa njima; *rec* je zlatna; redovi sa | ulaze na beats; crown: uspravna kruna iznad.',
  params: {
    text: 'tekst; *rec* = zlatna; | = novi red (obavezno)', beats: 'sidra za svaki red (opciono; inace red za redom); jos jedno sidro posle redova = kad iskacu *istaknute* reci',
    instant: 'true = ceo tekst vidljiv od prvog frejma (hook), „udari“ sa 1,12 na 1', crown: "true = uspravna kruna iznad pilule | 'hang' = kruna oslonjena na gornji levi ugao, pada nalevo (kao na naslovu)", size: 'velicina slova (podrazumevano 92)', pos: 'auto | top | broj (y centra)', dur: 's',
  },
  defaults: { pos: 'auto', dur: 2.4, size: 92 },
  autoOrder: ['iznad glave', 'iznad titlova', 'ispod lica'],
  shrink: (fx) => (fx.size > 64 ? { ...fx, size: fx.size - 6 } : null),
  build(fx) {
    const lines = parse(fx.text);
    let size = fx.size || 92;
    const width = (ln, sz) => ln.reduce((a, x, i) => a + textWidth(x.w, sz, { kind: 'display' }) + (i ? sz * 0.26 : 0), 0);
    while (size > 56 && Math.max(...lines.map((l) => width(l, size))) > 720) size -= 4;
    const gap = size * 0.26, lineH = size * 1.14, cap = capHeight('display', size);
    const padX = 54, padY = 34;
    const lw = lines.map((l) => width(l, size));
    const W = Math.max(...lw) + 2 * padX, H = lines.length * lineH - (lineH - cap) + 2 * padY + size * 0.18;
    const crownH = fx.crown === 'hang' ? 48 : fx.crown ? 70 : 0;
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'top' ? 340 : 1290;
    const y = cy - H / 2;
    const id = 'kn' + Math.round(cy);
    const nW = lines.reduce((a, l) => a + l.length, 0);
    return {
      posY: cy,
      boxes: [{ label: 'tekst', text: true, x: 540 - W / 2, y: y - crownH, w: W, h: H + crownH }],
      texts: [{ role: 'keyword', text: lines.map((l) => l.map((x) => x.w).join(' ')).join(' ') }],
      frame(t, dur) {
        const starts = lines.map((_, i) => (fx.instant ? 0 : fx._beats && fx._beats[i] != null ? fx._beats[i] : 0.08 + i * (lines[0].length * 0.09 + 0.25)));
        const kOut = easeIn(clamp01((t - (dur - 0.3)) / 0.3));
        if (t < starts[0] - 0.05 || kOut >= 1) return '';
        // vremena reci
        // dodatni beat (posle redova) = trenutak kad iskacu istaknute reci (*rec*), npr. kad se izgovore
        const accT = fx._beats && fx._beats[lines.length] != null ? fx._beats[lines.length] : null;
        const wt = []; lines.forEach((l, li) => l.forEach((x, wi) => wt.push(x.acc && accT != null ? accT : starts[li] + wi * 0.09)));
        const kw = wt.map((t0) => (fx.instant ? 1 : easeOutBack(clamp01((t - t0) / 0.42), 1.5)));
        const kwp = wt.map((t0) => (fx.instant ? 1 : easeOutBack(clamp01((t - 1 / 30 - t0) / 0.42), 1.5)));
        // pilula prati otkrivene reci (sirina) i redove (visina)
        let idx = 0, maxW = 0, linesOn = 0;
        lines.forEach((l, li) => {
          let ww = 0;
          l.forEach((x, wi) => { const k = clamp01(kw[idx + wi]); ww += (textWidth(x.w, size, { kind: 'display' }) + (wi ? gap : 0)) * Math.min(1, k); });
          if (kw[idx] > 0) linesOn = li + (fx.instant ? 1 : easeOutSmooth(clamp01((t - starts[li]) / 0.35)));
          maxW = Math.max(maxW, ww); idx += l.length;
        });
        void maxW;
        const pk0 = fx.instant ? 1 : easeOutSmooth(clamp01((t - starts[0] + 0.06) / 0.34));
        const pw = Math.max(H * 0.9, W * (0.25 + 0.75 * pk0)), ph = Math.max(0.01, (linesOn) * lineH - (lineH - cap) + 2 * padY + size * 0.18);
        const pk = fx.instant ? 1 : easeOutSmooth(clamp01((t - starts[0]) / 0.3));
        const ptop = y + (H - H) / 2;
        let s = `<defs><filter id="${id}sh" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#000" flood-opacity="0.3"/></filter></defs>`;
        s += `<rect x="${r2(540 - pw / 2)}" y="${r2(ptop)}" width="${r2(pw)}" height="${r2(Math.min(H, ph))}" rx="${r2(Math.min(44, H / 2))}" fill="${C.navy}" opacity="${r2(0.88 * pk)}" filter="url(#${id}sh)"/>`;
        // reci (svaki red centriran na svoju konacnu sirinu)
        idx = 0;
        lines.forEach((l, li) => {
          let pen = 540 - lw[li] / 2;
          const base = ptop + padY + cap + li * lineH;
          l.forEach((x, wi) => {
            const i = idx + wi, k = kw[i];
            const ww = textWidth(x.w, size, { kind: 'display' });
            if (k > 0.001) {
              const cx = pen + ww / 2, by = base;
              const sc = 0.45 + 0.55 * k, dy = (1 - Math.min(1, k)) * 26 - kOut * 30 * clamp01((t - (dur - 0.3) - i * 0.02) / 0.2);
              const mb = Math.min(5, Math.abs(k - kwp[i]) * 24);
              const bf = blurFilter(`${id}w${i}`, mb * 0.3, mb);
              const op = Math.min(1, k * 2) * (1 - kOut);
              s += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(op)}"${bf.attr} transform="translate(${r2(cx)} ${r2(by + dy)}) scale(${r2(sc * 1000) / 1000}) translate(${r2(-cx)} ${r2(-by)})">${textEl(x.w, { x: pen, y: by, size, fill: x.acc ? C.gold : C.cream, anchor: 'start' })}</g>`;
            }
            pen += ww + gap;
          });
          idx += l.length;
        });
        if (fx.crown === 'hang') {
          const ck = easeOutSmooth(clamp01((t - wt[0] - 0.25) / 0.4));
          const ax = 540 - pw / 2 + Math.min(44, H / 2) * 0.55, ay = ptop + 6;
          if (ck > 0) s += `<g opacity="${r2(ck * (1 - kOut))}" transform="translate(0 ${r2(-(1 - ck) * 22)})">${crownResting({ on: [ax, ay], side: 'left', s: 0.72, rot: 16, over: 0.35, gap: 2, fill: C.gold })}</g>`;
        } else if (fx.crown) {
          const ck = easeOutSmooth(clamp01((t - wt[wt.length - 1] - 0.1) / 0.4));
          if (ck > 0) s += `<g opacity="${r2(ck * (1 - kOut))}">${crownCentered({ cx: 540, cy: r2(ptop - 40 - (1 - ck) * 26), w: 76, fill: C.gold })}</g>`;
        }
        const slam = fx.instant ? 0.12 * (1 - easeOutSmooth(clamp01(t / 0.32))) : 0;
        const sc2 = (1 + slam) * (1 - 0.05 * kOut);
        void nW;
        return `<g transform="translate(540 ${r2(cy)}) scale(${r2(sc2 * 1000) / 1000}) translate(-540 ${r2(-cy)})">${s}</g>`;
      },
    };
  },
};
