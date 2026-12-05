// Mala oznaka: Inter 500 velikim slovima, gold-light na navy pilulici.
import { C } from '../lib/brand.mjs';
import { phase, rise, textEl, textWidth, capHeight, r2 } from '../lib/motion.mjs';

export default {
  name: 'label',
  kind: 'overlay',
  doc: 'Mala oznaka (Inter 500, VELIKA SLOVA, gold-light) na navy pilulici.',
  params: { text: 'do 3 reci (obavezno)', pos: 'auto | top | center | above-captions | broj (y centra)', dur: 's' },
  defaults: { pos: 'auto', dur: 2.5 },
  build(fx, ctx) {
    const size = 38, ls = 0.08;
    const txt = String(fx.text).toUpperCase();
    const w = textWidth(txt, size, { kind: 'body', weight: 500, letterSpacing: ls }) + 2 * 40;
    const h = 84;
    const zoneTop = ctx.zone?.y0 ?? 1450;
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'center' ? 820 : fx.pos === 'above-captions' ? zoneTop - 48 - h / 2 : 330;
    const x = 540 - w / 2, y = cy - h / 2;
    const ch = capHeight('body', size);
    return {
      posY: cy,
      boxes: [{ label: 'oznaka', text: true, x, y, w, h }],
      texts: [{ role: 'label', text: fx.text }],
      frame(t, dur) {
        const p = phase(t, dur);
        return `<g opacity="${p.a}" transform="translate(0 ${rise(p, 18)})"><rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${h}" rx="${h / 2}" fill="${C.navy}" opacity="0.7"/>${textEl(txt, { x: 540 + (ls * size) / 2, y: cy + ch / 2, size, kind: 'body', fill: C['gold-light'], letterSpacing: ls })}</g>`;
      },
    };
  },
};
