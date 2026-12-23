// Udarni natpis (Inter Black, crni obrub): reci „udare“ u kadar (skala 2,3 -> 1 sa prebacivanjem, nagib, kratko podrhtavanje),
// iza svake reci zlatni talas koji se siri. Redovi sa |, *rec* je zlatna, ostalo belo. Svaka rec moze na svoj beat.
// Za ubrzane, „clickbait“ uvode (parodija). Odluka vlasnika 02. 12. 2026: Inter Black samo za udarne natpise sa crnim obrubom.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeOutBack } from '../lib/motion.mjs';

const BLACK = '#000000';

export default {
  name: 'slam',
  kind: 'overlay',
  doc: 'Udarni natpis (Inter Black, crni obrub): reci udare jedna po jedna (beats), *rec* zlatna; redovi sa |, svaki red svoja velicina (sizes). Zlatni talas iza udarca. Za brze uvode.',
  params: {
    text: 'npr. "*60*|DANA" ili "*1* TRIK" (obavezno)', sizes: 'velicina po redu, npr. [230, 120] (podrazumevano 180)',
    x: 'centar x (podrazumevano 540)', y: 'centar bloka y (podrazumevano 370, iznad glave)', rot: 'nagib u stepenima (podrazumevano -4)',
    beats: 'sidra reci redom (podrazumevano sve odmah)', exit: 'pop (smanji se i nestane) | none (nestaje na rezu) | up (odleti gore)', ring: 'true = zlatni talas iza udarca',
  },
  defaults: { x: 540, y: 370, rot: -4, exit: 'pop', ring: true, dur: 1.5, pos: 'fixed' },
  build(fx) {
    const rows = String(fx.text).split('|');
    const sizes = rows.map((_, i) => Number((fx.sizes || [])[i] ?? (fx.sizes || [])[0] ?? 180));
    const gap = 18;
    const caps = sizes.map((s) => capHeight('heavy', s));
    const blockH = caps.reduce((a, b) => a + b, 0) + gap * (rows.length - 1);
    let y = fx.y - blockH / 2;
    const words = [];
    let maxW = 0;
    rows.forEach((row, ri) => {
      const size = sizes[ri], cap = caps[ri];
      const toks = row.trim().split(/\s+/).map((w) => ({ gold: /^\*.*\*$/.test(w), text: w.replace(/\*/g, '') }));
      const sp = textWidth(' ', size, { kind: 'heavy' });
      const ws = toks.map((tk) => textWidth(tk.text, size, { kind: 'heavy' }));
      const total = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
      maxW = Math.max(maxW, total);
      let pen = fx.x - total / 2;
      const base = y + cap;
      toks.forEach((tk, i) => {
        words.push({ ...tk, size, x: pen + ws[i] / 2, base, cy: base - cap / 2, w: ws[i], cap, sw: Math.max(6, size * 0.055) });
        pen += ws[i] + sp;
      });
      y = base + gap;
    });
    const top = fx.y - blockH / 2;
    const id = 'sl' + Math.round(fx.x + fx.y);
    return {
      posY: fx.y,
      boxes: [{ label: 'natpis', text: true, x: fx.x - maxW / 2 - 20, y: top - 20, w: maxW + 40, h: blockH + 40 }],
      texts: [{ role: 'label', text: String(fx.text).replace(/[*|]/g, ' ').replace(/\s+/g, ' ').trim() }],
      frame(t, dur) {
        const ko = fx.exit === 'none' ? 0 : easeIn(clamp01((t - (dur - 0.22)) / 0.22));
        let o = '';
        words.forEach((wd, i) => {
          const b = fx._beats?.[i] ?? (fx._beats?.length ? fx._beats[fx._beats.length - 1] : 0) ?? 0;
          const tt = t - b;
          if (tt < 0) return;
          const k = clamp01(tt / 0.34);
          const sc0 = 2.3 - 1.3 * easeOutBack(k, 1.9);
          const shake = tt < 0.42 ? Math.sin(tt * 70) * (1 - tt / 0.42) * 2.2 : 0;
          const rot = fx.rot - 9 * (1 - easeOutSmooth(k)) + shake;
          let sc = sc0, dy = 0, a = Math.min(1, k * 5);
          if (fx.exit === 'pop') { sc *= 1 + 0.12 * ko - 0.9 * ko * ko; a *= 1 - ko; }
          if (fx.exit === 'up') { dy = -ko * 260; a *= 1 - ko; }
          if (a <= 0.01 || sc <= 0.05) return;
          // talas iza udarca
          if (fx.ring && tt < 0.5) {
            const kr = easeOutSmooth(tt / 0.5);
            o += `<ellipse cx="${r2(wd.x)}" cy="${r2(wd.cy)}" rx="${r2(wd.w * (0.35 + 0.55 * kr))}" ry="${r2(wd.cap * (0.6 + 0.9 * kr))}" fill="none" stroke="${C.gold}" stroke-width="${r2(14 * (1 - kr) + 1)}" opacity="${r2((1 - kr) * 0.9)}"/>`;
          }
          o += `<g opacity="${r2(a)}" transform="translate(${r2(wd.x)} ${r2(wd.cy + dy)}) rotate(${r2(rot)}) scale(${r2(sc * 1000) / 1000}) translate(${r2(-wd.x)} ${r2(-wd.cy)})">`;
          o += textEl(wd.text, { x: wd.x, y: wd.base, size: wd.size, kind: 'heavy', fill: wd.gold ? C.gold : C.white, stroke: BLACK, strokeW: wd.sw });
          o += '</g>';
        });
        void id;
        return o;
      },
    };
  },
};
