// Grafikon „rezultat kroz vreme“, bez brojeva, odmah jasan:
//   compare (podrazumevano): „Sve odjednom“ (brz skok pa pad) naspram „1% svaki put“ (miran rast koji zavrsi najvise).
//   growth: samo kriva slozenog rasta (1 + rate)^dan sa krajnjim brojem.
//   progress: jedna linija napretka sa tackama (unosi kroz vreme), mali realni talasi, bez brojeva; oznaka bLabel na kraju.
// Kompaktan (staje iznad glave u talking-head kadru), linije se iscrtavaju, oznake na krajevima linija.
import { C } from '../lib/brand.mjs';
import { textEl, capHeight, r2, fxIn, wrapIn, easeInOut, clamp01, fmtSr } from '../lib/motion.mjs';

const N = 90;
const fastCrash = (u) => (u < 0.22 ? 0.12 + 0.68 * Math.sin((u / 0.22) * Math.PI / 2) : 0.8 - 0.62 * Math.pow((u - 0.22) / 0.78, 0.7));
const progress = (u) => 0.08 + 0.78 * u + 0.045 * Math.sin(u * Math.PI * 5.2) * (1 - u * 0.6);
const compound = (u, rate = 0.01, days = 365) => (Math.pow(1 + rate, u * days) - 1) / (Math.pow(1 + rate, days) - 1);

export default {
  name: 'chart',
  kind: 'overlay',
  doc: 'Grafikon bez brojeva: „Sve odjednom“ (skok pa pad) naspram „1% svaki put“ (miran rast do vrha); kompaktan, iznad glave. mode growth = kriva slozenog rasta sa brojem; progress = linija napretka sa tackama-unosima (bez brojeva).',
  params: {
    mode: 'compare (podrazumevano) | growth | progress', title: 'oznaka gore levo (opciono)',
    aLabel: 'linija koja pada (podrazumevano „Sve odjednom“)', bLabel: 'linija koja raste (podrazumevano „1% svaki put“)',
    dots: 'progress: broj tacaka-unosa (8)', rate: 'growth: dnevni rast (0,01)', days: 'growth: dana (365)', endSub: 'growth: tekst ispod broja',
    pos: 'auto | broj (y centra)', dur: 's',
  },
  defaults: { mode: 'compare', aLabel: 'Sve odjednom', bLabel: '1% svaki put', rate: 0.01, days: 365, endSub: 'za godinu dana', pos: 'auto', dur: 4, scale: 1 },
  shrink: (fx) => (fx.scale > 0.82 ? { ...fx, scale: +(fx.scale - 0.06).toFixed(2) } : null),
  build(fx) {
    const k = fx.scale || 1;
    const w = 816, x = 132, pad = Math.round(36 * k);
    const tSize = Math.round(32 * k), tCap = capHeight('body', tSize);
    const head = fx.title ? tCap + Math.round(20 * k) : 0;
    const plotH = Math.round(200 * k);
    const h = Math.round(2 * pad + head + plotH);
    const cy = typeof fx.pos === 'number' ? fx.pos : 820;
    const y = cy - h / 2;
    const labW = Math.round(250 * k);                       // mesto za oznake na desnom kraju linija
    const px0 = x + pad + 6, px1 = x + w - pad - labW, py0 = y + pad + head + 10, py1 = y + h - pad - 6;
    const X = (u) => px0 + (px1 - px0) * u, Y = (v) => py1 - (py1 - py0) * v;
    const id = 'ch' + Math.round(cy);
    const path = (fn, upTo) => { let d = ''; const m = Math.max(1, Math.round(N * upTo)); for (let i = 0; i <= m; i++) { const u = Math.min(upTo, i / N); d += `${d ? 'L' : 'M'}${r2(X(u))} ${r2(Y(fn(u)))}`; } return d; };
    const lSize = Math.round(34 * k);
    return {
      posY: cy,
      boxes: [{ label: 'grafikon', text: true, x, y, w, h }],
      texts: [...(fx.title ? [{ role: 'label', text: fx.title }] : []), ...(fx.mode === 'progress' ? [] : [{ role: 'body', text: fx.aLabel }]), { role: 'body', text: fx.bLabel }],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.45, from: 0.95, rise: 18, blur: 10 });
        const p = easeInOut(clamp01((t - 0.35) / Math.min(2.4, dur * 0.62)));
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${h}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        if (fx.title) s += textEl(String(fx.title).toUpperCase(), { x: x + pad, y: y + pad + tCap, size: tSize, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08 });
        if (p <= 0) return wrapIn(s, st, { cx: 540, cy, id });
        if (fx.mode === 'progress') {
          const nd = fx.dots || 8;
          s += `<path d="${path(progress, p)}" stroke="${C.gold}" stroke-width="${r2(8 * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
          for (let i = 1; i <= nd; i++) {
            const u = i / nd; if (u > p + 1e-6) break;
            const a = clamp01((p - u) / 0.06 + 0.35);
            s += `<circle cx="${r2(X(u))}" cy="${r2(Y(progress(u)))}" r="${r2((7 + 3 * a) * k)}" fill="${C.cream}" opacity="${r2(0.55 + 0.45 * a)}"/>`;
          }
          s += `<circle cx="${r2(X(p))}" cy="${r2(Y(progress(p)))}" r="${r2(12 * k)}" fill="${C.gold}"/>`;
          const kl = clamp01((p - 0.82) / 0.18);
          if (kl > 0) s += textEl(fx.bLabel, { x: px1 + 24, y: Y(progress(1)) + lSize * 0.36, size: lSize, kind: 'body', fill: C['gold-light'], anchor: 'start', opacity: r2(kl) });
        } else if (fx.mode === 'growth') {
          const vmax = Math.pow(1 + fx.rate, fx.days), dd = fx.days * p, v = Math.pow(1 + fx.rate, dd);
          s += `<path d="${path((u) => compound(u, fx.rate, fx.days), p)}" stroke="${C.gold}" stroke-width="${r2(8 * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
          s += `<circle cx="${r2(X(p))}" cy="${r2(Y(compound(p, fx.rate, fx.days)))}" r="${r2(11 * k)}" fill="${C.gold}"/>`;
          s += textEl(`${fmtSr(v, v < 10 ? 1 : 0)}×`, { x: X(p) + 22, y: Y(compound(p, fx.rate, fx.days)) + 20, size: Math.round(64 * k), anchor: 'start' });
          void vmax;
        } else {
          // „sve odjednom“: tanja krem linija; „1% svaki put“: debela zlatna
          s += `<path d="${path(fastCrash, p)}" stroke="${C.cream}" stroke-opacity="0.6" stroke-width="${r2(6 * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
          s += `<path d="${path((u) => 0.04 + 0.92 * compound(u), p)}" stroke="${C.gold}" stroke-width="${r2(9 * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
          s += `<circle cx="${r2(X(p))}" cy="${r2(Y(0.04 + 0.92 * compound(p)))}" r="${r2(11 * k)}" fill="${C.gold}"/>`;
          s += `<circle cx="${r2(X(p))}" cy="${r2(Y(fastCrash(p)))}" r="${r2(8 * k)}" fill="${C.cream}" opacity="0.7"/>`;
          const kl = clamp01((p - 0.82) / 0.18);
          if (kl > 0) {
            s += textEl(fx.bLabel, { x: px1 + 24, y: Y(0.96) + lSize * 0.36, size: lSize, kind: 'body', fill: C['gold-light'], anchor: 'start', opacity: r2(kl) });
            s += textEl(fx.aLabel, { x: px1 + 24, y: Y(fastCrash(1)) + lSize * 0.36, size: lSize, kind: 'body', fill: C.cream, anchor: 'start', opacity: r2(kl * 0.8) });
          }
        }
        return wrapIn(s, st, { cx: 540, cy, id });
      },
    };
  },
};
