// Dip: kratko u navy pa nazad, centrirano na rez. Radi kao sloj (bez zamrzavanja kadra).
import { C } from '../lib/brand.mjs';
import { easeInOut, r2 } from '../lib/motion.mjs';

export default {
  name: 'dip',
  kind: 'overlay',
  cut: true,
  doc: 'Tranzicija: pretapanje u navy i nazad, centrirano na rez (12-16 fr).',
  params: { frames: 'trajanje u frejmovima (podrazumevano 14)' },
  defaults: { frames: 14 },
  build() {
    return {
      boxes: [], texts: [],
      frame(t, dur) {
        const x = t / dur;                    // 0..1, rez je na 0.5
        const hold = 1.5 / 30 / dur;          // ~1,5 frejm pun navy oko reza
        const a = x < 0.5 - hold ? easeInOut(x / (0.5 - hold)) : x > 0.5 + hold ? easeInOut((1 - x) / (0.5 - hold)) : 1;
        return `<rect width="1080" height="1920" fill="${C.navy}" opacity="${r2(a)}"/>`;
      },
    };
  },
};
