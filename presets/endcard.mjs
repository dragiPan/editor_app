// Zavrsna kartica: navy kadar, kruna iznad teksta „Routine King“, ispod kratka poruka. Dodaje vreme na kraj klipa.
import { C, crownCentered } from '../lib/brand.mjs';
import { textEl, capHeight, r2, easeOut, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'endcard',
  kind: 'append',
  doc: 'Navy kadar na kraju (dodaje vreme, zvuk se dopunjuje tisinom): zlatna kruna, „Routine King“, poruka.',
  params: { text: 'poruka ispod (podrazumevano „Tvoj put, tvoj tempo.“)', dur: 's (podrazumevano 2)' },
  defaults: { text: 'Tvoj put, tvoj tempo.', dur: 2 },
  build(fx) {
    const crownW = 200;
    const nameSize = 96, msgSize = 46;
    return {
      boxes: [],
      texts: [{ role: 'body', text: fx.text }],
      frame(t) {
        const e = (d, l = 0.45) => easeOut(clamp01((t - d) / l));
        const k1 = e(0.05), k2 = e(0.22), k3 = e(0.4);
        let s = `<rect width="1080" height="1920" fill="${C.navy}"/>`;
        s += `<g opacity="${r2(k1)}" transform="translate(0 ${r2(-(1 - k1) * 10)})">${crownCentered({ cx: 540, cy: 760, w: crownW, fill: C.gold })}</g>`;
        s += `<g opacity="${r2(k2)}" transform="translate(0 ${r2((1 - k2) * 20)})">${textEl('Routine King', { x: 540, y: 760 + crownW / 2 + 60 + capHeight('display', nameSize), size: nameSize })}</g>`;
        if (fx.text) s += `<g opacity="${r2(k3)}" transform="translate(0 ${r2((1 - k3) * 20)})">${textEl(fx.text, { x: 540, y: 1080 + 40, size: msgSize, kind: 'body', fill: C['gold-light'] })}</g>`;
        return s;
      },
    };
  },
};
