// Crown-wipe (potpis brenda): kanonska kruna kao maska ravnomerno raste od centra i otkriva novi kadar.
// Poslednjih ~25% trajanja maska se pretapa u punu (prorez krune ne preseca ekran kao traka).
import { crownBox } from '../lib/brand.mjs';
import { r2, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'crown-wipe',
  kind: 'mask',
  cut: true,
  doc: 'Tranzicija: kruna kao maska raste od centra i otkriva novi kadar (14-20 fr). Bez konture i sjaja.',
  params: { frames: 'trajanje u frejmovima (podrazumevano 18)' },
  defaults: { frames: 18 },
  build() {
    return {
      // maska: belo = novi kadar
      frame(t, dur) {
        const x = clamp01(t / dur);
        const g = Math.pow(x, 2.1);                    // ubrzan rast (mirno na pocetku)
        const w = r2(8 + g * 3600);
        const fade = r2(clamp01((x - 0.72) / 0.28));
        // centar tela krune (y ~ 40 od 91) u centru kadra
        const h = w * (91.09 / 91.41);
        let s = `<rect width="1080" height="1920" fill="#000"/>`;
        s += crownBox({ x: 540 - w / 2, y: 960 - h * (40 / 91.09), w, fill: '#FFF' });
        if (fade > 0) s += `<rect width="1080" height="1920" fill="#FFF" opacity="${fade}"/>`;
        return s;
      },
    };
  },
};
