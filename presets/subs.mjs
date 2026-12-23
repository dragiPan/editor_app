// Mali titlovi za klip koji nema DPX Captions izvoz (samo kad ih vlasnik izricito trazi ovde, 23. 12. 2026).
// Jedan red, Inter Black, beo sa crnim obrubom, bez animacije; vremena su u sekundama klipa.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight } from '../lib/motion.mjs';

export default {
  name: 'subs',
  kind: 'overlay',
  doc: 'Mali titlovi u jednom redu (beo Inter Black, crni obrub, bez animacije) za klip bez titlova iz DPX Captions; samo na zahtev vlasnika.',
  params: {
    lines: '[[od, do, "tekst"], ...] u sekundama klipa (obavezno)',
    y: 'y centra reda (podrazumevano 1420)', x: 'x centra (podrazumevano 510 = sredina sigurne zone)',
    size: 'velicina slova (podrazumevano 44)', maxW: 'najveca sirina; duzi red se smanji (podrazumevano 850)', dur: 's (do kraja poslednjeg reda)',
  },
  defaults: { y: 1420, x: 510, size: 44, maxW: 850, dur: 3, pos: 'fixed', allowFace: false },
  build(fx) {
    const x = Number(fx.x), y = Number(fx.y), max = Number(fx.size), sw = Math.max(3.5, max * 0.1), t0 = Number(fx.at?.t) || 0;
    let widest = 0;
    const rows = (fx.lines || []).map(([a, b, text], i, all) => {
      if (!(b > a) || (i && a < all[i - 1][1] - 1e-6)) throw new Error(`subs: lose vreme reda ${i + 1} („${text}“)`);
      let size = max;
      while (size > 24 && textWidth(text, size, { kind: 'heavy' }) > Number(fx.maxW)) size -= 1;
      widest = Math.max(widest, textWidth(text, size, { kind: 'heavy' }));
      return { a: a - t0, b: b - t0, svg: textEl(text, { x, y: y + capHeight('heavy', size) / 2, size, kind: 'heavy', fill: C.white, stroke: '#000000', strokeW: sw }) };
    });
    const h = capHeight('heavy', max) * 1.4;
    return {
      boxes: [{ label: 'titlovi', text: true, x: x - widest / 2 - sw, y: y - h / 2 - sw, w: widest + 2 * sw, h: h + 2 * sw }],
      texts: rows.length ? [{ role: 'keyword', text: 'titlovi' }] : [],
      // na ceo frejm: inace zamucenje u pokretu pomesa dva reda na smeni
      frame(t) { const f = Math.round(t * 30) / 30 + 1e-3; return rows.find((r) => f >= r.a && f < r.b)?.svg || ''; },
    };
  },
};
