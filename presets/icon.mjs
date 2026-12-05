// Ikonica + naslov: zlatna linijska ikonica (Lucide) i kratak tekst na navy kartici. Za pojmove bez fotografije
// (npr. biciklisticki tim, trofej, korak). Ikonica ulazi sa blagim okretom i rastom, reci jedna po jedna.
import { C, crownCentered } from '../lib/brand.mjs';
import { iconAt } from '../lib/icons.mjs';
import { fitText, capHeight, textEl, r2, fxIn, wrapIn, wordsReveal, easeOutSmooth } from '../lib/motion.mjs';

export default {
  name: 'icon',
  kind: 'overlay',
  doc: 'Zlatna linijska ikonica (lucide:ime) sa naslovom i podnaslovom na navy kartici; za pojmove bez slike. Opciono kruna uspravno iznad ikonice.',
  params: { icon: 'ime ikonice, npr. bike, trophy, footprints (skini: asset icon lucide:ime) (obavezno)', text: 'naslov, Playfair (obavezno)', sub: 'podnaslov, Inter (opciono)', crown: 'true = mala kruna iznad ikonice', pos: 'auto | broj (y centra)', dur: 's' },
  defaults: { pos: 'auto', dur: 3, scale: 1 },
  shrink: (fx) => (fx.scale > 0.75 ? { ...fx, scale: +(fx.scale - 0.07).toFixed(2) } : null),
  build(fx) {
    const k = fx.scale || 1;
    const iconS = Math.round(132 * k), pad = Math.round(44 * k), gap = Math.round(36 * k);
    const textW = 816 - 2 * pad - iconS - gap;
    const fit = fitText(fx.text, { kind: 'display', maxW: textW, maxSize: Math.round(76 * k), minSize: Math.round(60 * k), maxLines: 2, lineH: 1.1 });
    const cap = capHeight('display', fit.size);
    const subFit = fx.sub ? fitText(fx.sub, { kind: 'body', weight: 500, maxW: textW, maxSize: Math.round(36 * k), minSize: Math.round(32 * k), maxLines: 2, lineH: 1.25 }) : null;
    const subGap = Math.round(18 * k);
    const subH = subFit ? subGap + capHeight('body', subFit.size) + (subFit.lines.length - 1) * subFit.lineH : 0;
    const textH = cap + (fit.lines.length - 1) * fit.lineH + subH;
    const crownH = fx.crown ? Math.round(iconS * 0.42) : 0;
    const h = Math.round(2 * pad + Math.max(iconS + crownH, textH + fit.size * 0.15));
    const cy = typeof fx.pos === 'number' ? fx.pos : 820;
    const x = 132, y = cy - h / 2, w = 816;
    const ix = x + pad, iy = cy - iconS / 2 + crownH / 2;
    const tx = ix + iconS + gap, base = cy - textH / 2 + cap;
    const id = 'ic' + Math.round(cy);
    return {
      posY: cy,
      boxes: [{ label: 'kartica', text: true, x, y, w, h }],
      texts: [{ role: 'keyword', text: fx.text }, ...(fx.sub ? [{ role: 'body', text: fx.sub }] : [])],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.5, from: 0.94, rise: 18, blur: 10 });
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${h}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        const ki = easeOutSmooth((t - 0.08) / 0.6);
        if (ki > 0) {
          const sc = r2(0.6 + 0.4 * ki), rot = r2((1 - ki) * -14), c = [ix + iconS / 2, iy + iconS / 2];
          s += `<g opacity="${r2(Math.min(1, ki * 1.5))}" transform="translate(${c[0]} ${c[1]}) rotate(${rot}) scale(${sc}) translate(${-c[0]} ${-c[1]})">${iconAt(fx.icon, { x: ix, y: iy, size: iconS, color: C.gold })}</g>`;
        }
        if (fx.crown) {
          const kc = easeOutSmooth((t - 0.45) / 0.5);
          if (kc > 0) s += `<g opacity="${r2(Math.min(1, kc * 1.6))}" transform="translate(0 ${r2((1 - kc) * -14)})">${crownCentered({ cx: ix + iconS / 2, cy: iy - crownH * 0.55, w: iconS * 0.42, fill: C.gold })}</g>`;
        }
        s += wordsReveal(fit.lines, { x: tx, baseY: base, size: fit.size, lineH: fit.lineH, t, delay: 0.18, stagger: 0.07, id, anchor: 'start' });
        if (subFit) {
          const ks = easeOutSmooth((t - 0.45) / 0.5);
          if (ks > 0) subFit.lines.forEach((l, i) => {
            const yy = base + (fit.lines.length - 1) * fit.lineH + subGap + capHeight('body', subFit.size) + i * subFit.lineH;
            s += `<g opacity="${r2(Math.min(1, ks * 1.5))}" transform="translate(${r2((1 - ks) * -20)} 0)">${textEl(l.text, { x: tx, y: yy, size: subFit.size, kind: 'body', fill: C['gold-light'], anchor: 'start' })}</g>`;
          });
        }
        return wrapIn(s, st, { cx: 540, cy, id });
      },
    };
  },
};
