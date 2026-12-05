// Kljucna rec: krem Playfair na navy kartici; kartica izranja iz zamucenja, reci ulaze jedna po jedna. Bez ukrasnih linija.
import { C } from '../lib/brand.mjs';
import { fitText, capHeight, r2, fxIn, wrapIn, wordsReveal } from '../lib/motion.mjs';

export default {
  name: 'keyword',
  kind: 'overlay',
  doc: 'Istice rec/frazu: krem Playfair na navy kartici (iznad titlova, ili iznad glave ako dodiruje lice); reci ulaze jedna po jedna.',
  params: { text: 'rec ili kratka fraza (obavezno)', pos: 'auto (iznad titlova, a ako dodiruje lice: iznad glave) | above-captions | center | broj (y donje ivice kartice)', dur: 's' },
  defaults: { pos: 'auto', dur: 1.6 },
  shrink: (fx) => ((fx.maxSize || 104) > 72 ? { ...fx, maxSize: (fx.maxSize || 104) - 8 } : null),
  autoOrder: ['iznad titlova', 'iznad glave', 'ispod lica'],
  build(fx, ctx) {
    const fit = fitText(fx.text, { kind: 'display', maxW: 700, maxSize: fx.maxSize || 104, minSize: 72, maxLines: 2 });
    const cap = capHeight('display', fit.size);
    const padX = 56, padY = 44;
    const textH = cap + (fit.lines.length - 1) * fit.lineH + fit.size * 0.2;
    const w = Math.max(...fit.lines.map((l) => l.w)) + 2 * padX;
    const h = 2 * padY + textH;
    const zoneTop = ctx.zone?.y0 ?? 1450;
    const bottom = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'center' ? 960 + h / 2 : zoneTop - 44;
    const x = 540 - w / 2, y = bottom - h;
    const base = y + padY + cap;
    const id = 'kw' + Math.round(y);
    return {
      posY: bottom,
      boxes: [{ label: 'kartica', text: true, x, y, w, h }],
      texts: [{ role: 'keyword', text: fx.text, ok: fit.ok }],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.45, from: 0.9, rise: 18, blur: 10 });
        let s = `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        s += wordsReveal(fit.lines, { x: 540, baseY: base, size: fit.size, lineH: fit.lineH, t, delay: 0.1, stagger: 0.08, inDur: 0.45, id });
        return wrapIn(s, st, { cx: 540, cy: y + h / 2, id });
      },
    };
  },
};
