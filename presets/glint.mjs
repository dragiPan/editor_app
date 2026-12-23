// Odsjaj (iskra) na tacki u kadru, npr. na vrhu prsta koji pokazuje „jedan“: velika cetvorokraka zvezdica + dve male,
// zablesne i nestane (~0,6 s). Vise blesaka: beats. Malo, ne prekriva lice.
import { C } from '../lib/brand.mjs';
import { sparkle } from './flycard.mjs';
import { r2, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'glint',
  kind: 'overlay',
  doc: 'Odsjaj na tacki (npr. vrh prsta): cetvorokraka iskra + dve male, zablesne ~0,6 s. Vise blesaka na beats.',
  params: { x: 'x tacke (obavezno)', y: 'y tacke (obavezno)', size: 'velicina u px (podrazumevano 60)', beats: 'sidra blesaka (podrazumevano jedan na pocetku)', dur: 's' },
  defaults: { size: 60, dur: 0.8, pos: 'fixed' },
  build(fx) {
    const s = Number(fx.size);
    return {
      boxes: [{ label: 'odsjaj', x: fx.x - s, y: fx.y - s, w: 2 * s, h: 2 * s }],
      texts: [],
      frame(t) {
        const bs = fx._beats?.length ? fx._beats : [0];
        let o = '';
        for (const b of bs) {
          const tt = t - b;
          if (tt < 0 || tt > 0.65) continue;
          const k = clamp01(tt / 0.65);
          const p = Math.sin(Math.PI * Math.pow(k, 0.6));
          const glow = `<circle cx="${fx.x}" cy="${fx.y}" r="${r2(s * 0.9 * p)}" fill="${C['gold-light']}" opacity="${r2(0.35 * p)}"/>`;
          o += glow + sparkle(fx.x, fx.y, s * p, C.white, tt * 120);
          const p2 = Math.sin(Math.PI * clamp01((tt - 0.08) / 0.45));
          if (p2 > 0) { o += sparkle(fx.x + s * 0.75, fx.y - s * 0.55, s * 0.32 * p2, C.cream, -tt * 160); o += sparkle(fx.x - s * 0.6, fx.y + s * 0.6, s * 0.22 * p2, C['gold-light'], tt * 200); }
        }
        return o;
      },
    };
  },
};
