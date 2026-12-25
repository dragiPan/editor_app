// Mali titlovi za klip koji nema DPX Captions izvoz (samo kad ih vlasnik izricito trazi ovde, 23. 12. 2026).
// Jedan red, Inter Black, beo sa crnim obrubom, bez animacije; vremena su u sekundama klipa.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight } from '../lib/motion.mjs';

// `hl: true` = rec koja se upravo izgovara je zlatna (vlasnik, 24. 12. 2026); tada red ima i pocetke reci:
// [od, do, "tekst", [t1, t2, ...]] (jedno vreme po reci razdvojenoj razmakom).
export default {
  name: 'subs',
  kind: 'overlay',
  doc: 'Mali titlovi u jednom redu (beo Inter Black, crni obrub, bez animacije) za klip bez titlova iz DPX Captions; samo na zahtev vlasnika.',
  params: {
    lines: '[[od, do, "tekst"], ...] u sekundama klipa (obavezno)',
    hl: 'true = izgovorena rec je zlatna; red tada ima 4. clan: pocetke reci [t1, t2, ...] u s klipa (podrazumevano false)',
    hlColor: 'boja izgovorene reci (podrazumevano #FFD84D: nasa zlatna, ista nijansa, svetlija radi kontrasta na kozi i bradi)',
    y: 'y centra reda (podrazumevano 1420)', x: 'x centra (podrazumevano 510 = sredina sigurne zone)',
    size: 'velicina slova (podrazumevano 44)', maxW: 'najveca sirina; duzi red se smanji (podrazumevano 850)', dur: 's (do kraja poslednjeg reda)',
  },
  defaults: { y: 1420, x: 510, size: 44, maxW: 850, hl: false, hlColor: '#FFD84D', dur: 3, pos: 'fixed', allowFace: false },
  build(fx) {
    const x = Number(fx.x), y = Number(fx.y), max = Number(fx.size), sw = Math.max(3.5, max * 0.1), t0 = Number(fx.at?.t) || 0;
    let widest = 0;
    const rows = (fx.lines || []).map(([a, b, text, starts], i, all) => {
      if (!(b > a) || (i && a < all[i - 1][1] - 1e-6)) throw new Error(`subs: lose vreme reda ${i + 1} („${text}“)`);
      let size = max;
      while (size > 24 && textWidth(text, size, { kind: 'heavy' }) > Number(fx.maxW)) size -= 1;
      widest = Math.max(widest, textWidth(text, size, { kind: 'heavy' }));
      const base = { a: a - t0, b: b - t0 };
      if (fx.hl) {
        const words = text.split(' ');
        if (starts?.length !== words.length) throw new Error(`subs: red ${i + 1} („${text}“) ima ${words.length} reci, a ${starts?.length ?? 0} vremena`);
        const by = y + capHeight('heavy', size) / 2, left = x - textWidth(text, size, { kind: 'heavy' }) / 2;
        const pos = words.map((_, k) => left + (k ? textWidth(words.slice(0, k).join(' ') + ' ', size, { kind: 'heavy' }) : 0));
        const variant = (on) => words.map((w, k) => textEl(w, { x: pos[k], y: by, size, kind: 'heavy', anchor: 'start', fill: k === on ? fx.hlColor : C.white, stroke: '#000000', strokeW: sw })).join('');
        return { ...base, starts: starts.map((s) => s - t0), svgs: words.map((_, k) => variant(k)) };
      }
      return { ...base, svg: textEl(text, { x, y: y + capHeight('heavy', size) / 2, size, kind: 'heavy', fill: C.white, stroke: '#000000', strokeW: sw }) };
    });
    const h = capHeight('heavy', max) * 1.4;
    return {
      boxes: [{ label: 'titlovi', text: true, x: x - widest / 2 - sw, y: y - h / 2 - sw, w: widest + 2 * sw, h: h + 2 * sw }],
      texts: rows.length ? [{ role: 'keyword', text: 'titlovi' }] : [],
      // na ceo frejm: inace zamucenje u pokretu pomesa dva reda na smeni
      frame(t) { const f = Math.round(t * 30) / 30 + 1e-3; const r = rows.find((q) => f >= q.a && f < q.b);
        if (!r) return '';
        if (!r.svgs) return r.svg;
        let k = 0; while (k + 1 < r.starts.length && f >= r.starts[k + 1]) k++;
        return r.svgs[k]; },
    };
  },
};
