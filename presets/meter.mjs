// Merac: traka koja se puni ili prazni (npr. energija 100 % -> 5 %), sa brojem i oznakom. Zlatna traka, navy kartica.
// Vise koraka: steps [{ at, value }] (svaki korak na svoju rec iz govora).
import { C } from '../lib/brand.mjs';
import { iconAt } from '../lib/icons.mjs';
import { textEl, capHeight, r2, fxIn, wrapIn, easeInOut, clamp01, fmtSr } from '../lib/motion.mjs';

export default {
  name: 'meter',
  kind: 'overlay',
  doc: 'Traka koja se puni ili prazni (npr. Energija 100 % -> 5 %), broj prati traku; koraci steps [{ at, value }] na reci iz govora; opciona ikonica.',
  params: { label: 'oznaka, npr. Energija (obavezno)', from: 'pocetna vrednost 0-100 (podrazumevano 100)', to: 'krajnja 0-100 (ako nema steps)', steps: '[{ at, value }] koraci na citate (opciono)', unit: 'podrazumevano %', icon: 'lucide ikonica levo od oznake (opciono)', pos: 'auto | broj (y centra)', dur: 's' },
  defaults: { from: 100, unit: '%', pos: 'auto', dur: 3, scale: 1 },
  shrink: (fx) => (fx.scale > 0.8 ? { ...fx, scale: +(fx.scale - 0.06).toFixed(2) } : null),
  build(fx) {
    const k = fx.scale || 1;
    const pad = Math.round(44 * k), labelSize = Math.round(38 * k), numSize = Math.round(96 * k), barH = Math.round(30 * k);
    const iconS = fx.icon ? Math.round(60 * k) : 0;
    const cap = capHeight('display', numSize);
    const h = Math.round(2 * pad + cap + 30 * k + barH);
    const cy = typeof fx.pos === 'number' ? fx.pos : 820;
    const x = 132, w = 816, y = cy - h / 2;
    const bx = x + pad, bw = w - 2 * pad, by = y + h - pad - barH;
    const id = 'mt' + Math.round(cy);
    const keys = [{ t: 0.3, v: fx.from }, ...(fx._steps?.length ? fx._steps : [{ t: Math.max(0.9, (fx.dur || 3) * 0.75), v: fx.to }])];
    const valAt = (t) => {
      if (t <= keys[0].t) return keys[0].v;
      for (let i = 1; i < keys.length; i++) if (t <= keys[i].t + 0.6) { const a = keys[i - 1], b = keys[i]; if (t < b.t) return a.v; return a.v + (b.v - a.v) * easeInOut((t - b.t) / 0.6); }
      return keys[keys.length - 1].v;
    };
    return {
      posY: cy,
      boxes: [{ label: 'merac', text: true, x, y, w, h }],
      texts: [{ role: 'label', text: fx.label }],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.45, from: 0.94, rise: 18, blur: 10 });
        const v = clamp01(valAt(t) / 100) * 100;
        const top = y + pad;
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${h}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        if (fx.icon) s += iconAt(fx.icon, { x: bx, y: top + (cap - iconS) / 2 + 2, size: iconS, color: C['gold-light'] });
        s += textEl(String(fx.label).toUpperCase(), { x: bx + (iconS ? iconS + 18 : 0), y: top + cap / 2 + capHeight('body', labelSize) / 2, size: labelSize, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08 });
        s += textEl(`${fmtSr(Math.round(v))} ${fx.unit}`.trim(), { x: bx + bw, y: top + cap, size: numSize, anchor: 'end' });
        s += `<rect x="${bx}" y="${by}" width="${bw}" height="${barH}" rx="${barH / 2}" fill="${C['navy-light']}"/>`;
        s += `<rect x="${bx}" y="${by}" width="${r2(Math.max(barH, (bw * v) / 100))}" height="${barH}" rx="${barH / 2}" fill="${C.gold}"/>`;
        return wrapIn(s, st, { cx: 540, cy, id });
      },
    };
  },
};
