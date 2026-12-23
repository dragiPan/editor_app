// Rang lista „TOP 5“ (domaći edit): naslov gore, ispod prazna mesta 5, 4, 3, 2, 1 (brojevi izlaze jedan za drugim),
// a stavka se upiše slovo po slovo na svoje mesto kad je govornik spomene (items[].at). Inter Black, beli sa crnim
// obrubom (odluka vlasnika 02. 12. 2026), brojevi zlatni. Bez kartice i bez pokreta osim upisivanja.
// `hide`: [[od, do], ...] u sekundama klipa, kad se govornik nagne preko liste (lista se tad kratko skloni, naslov ostaje).
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01 } from '../lib/motion.mjs';

const BLACK = '#000000';

export default {
  name: 'ranklist',
  kind: 'overlay',
  doc: 'Rang lista: naslov gore + prazna mesta 5..1 ispod (brojevi izlaze redom), stavka se upiše slovo po slovo na svoj citat. Inter Black, crni obrub.',
  params: {
    title: 'naslov, npr. „Top 5 najgorih upala“ ili niz redova ["Top 5", "najgorih upala"] (ide velikim slovima)',
    titleGap: 'razmak redova naslova u px (podrazumevano 26)',
    items: '[{ text, at }] redom kako se upisuju (prvi ide na najveći broj) (obavezno)',
    x: 'levi rub liste u px (podrazumevano 60)', titleY: 'osnovna linija poslednjeg reda naslova (podrazumevano 360)',
    y: 'osnovna linija prvog reda liste (podrazumevano 500)', rowGap: 'razmak redova u px (podrazumevano 108)',
    size: 'veličina stavki (podrazumevano 64)', titleSize: 'najveća veličina naslova, broj ili niz po redu (podrazumevano 84)',
    stagger: 's između brojeva na ulazu (podrazumevano 0.14)', type: 's upisivanja jedne stavke (podrazumevano 0.35)',
    hide: '[[od, do], ...] s klipa: lista (bez naslova) se skloni', dur: 's (ili until)',
  },
  defaults: { x: 60, titleY: 360, y: 500, rowGap: 108, size: 64, titleSize: 84, titleGap: 26, stagger: 0.14, type: 0.35, pos: 'fixed', allowFace: false, dur: 10 },
  build(fx, ctx) {
    const n = fx.items.length;
    const x = Number(fx.x), size = Number(fx.size), rowGap = Number(fx.rowGap), y0 = Number(fx.y);
    // naslov: jedan red ili vise redova (niz); svaki red sto veci, ali u sigurnoj zoni (centar 540, sirina do 2·(948−540))
    const tLines = (Array.isArray(fx.title) ? fx.title : [fx.title || '']).map((l) => String(l).toUpperCase());
    const tMaxW = 2 * (948 - 540) - 24, tGap = Number(fx.titleGap);
    const tl = tLines.map((text, i) => {
      let ts = Number(Array.isArray(fx.titleSize) ? fx.titleSize[i] : fx.titleSize);
      while (ts > 40 && textWidth(text, ts, { kind: 'heavy' }) > tMaxW) ts -= 2;
      return { text, ts, w: textWidth(text, ts, { kind: 'heavy' }), cap: capHeight('heavy', ts), sw: Math.max(6, ts * 0.08) };
    });
    { let b = Number(fx.titleY); for (let i = tl.length - 1; i >= 0; i--) { tl[i].base = b; b -= tl[i].cap + tGap; } }
    const tW = Math.max(...tl.map((l) => l.w)), tSW = Math.max(...tl.map((l) => l.sw)), tTop = tl[0].base - tl[0].cap;
    const sw = Math.max(6, size * 0.08), cap = capHeight('heavy', size);
    const numW = Math.max(...fx.items.map((_, i) => textWidth(`${n - i}.`, size, { kind: 'heavy' })));
    const gapNum = size * 0.32;
    const rows = fx.items.map((it, i) => ({ rank: n - i, text: String(it.text), base: y0 + i * rowGap, tLocal: fx._itemTimes?.[i] ?? 1 + i }));
    const maxTextW = Math.max(...rows.map((r) => textWidth(r.text, size, { kind: 'heavy' })));
    const listW = numW + gapNum + maxTextW;
    const t0 = 0.25; // brojevi krecu malo posle naslova
    const hide = (fx.hide || []).map(([a, b]) => [Number(a) - (ctx.start ?? 0), Number(b) - (ctx.start ?? 0)]);
    const listAlpha = (t) => {
      let a = 1;
      for (const [h0, h1] of hide) {
        if (t > h0 - 0.15 && t < h1 + 0.15) a = Math.min(a, Math.max(clamp01((h0 - t) / 0.15), clamp01((t - h1) / 0.15)));
      }
      return a;
    };
    return {
      boxes: [
        { label: 'naslov', text: true, x: 540 - tW / 2 - tSW, y: tTop - tSW, w: tW + 2 * tSW, h: Number(fx.titleY) - tTop + 2 * tSW },
        { label: 'lista', text: true, x: x - sw, y: y0 - cap - sw, w: listW + 2 * sw, h: (n - 1) * rowGap + cap + 2 * sw },
      ],
      texts: [{ role: 'label', text: tLines.join(' ') }, ...rows.map((r) => ({ role: 'label', text: r.text }))],
      frame(t) {
        let s = tl.map((l) => textEl(l.text, { x: 540, y: l.base, size: l.ts, kind: 'heavy', fill: C.white, stroke: BLACK, strokeW: l.sw, anchor: 'middle' })).join('');
        const la = listAlpha(t);
        if (la <= 0.003) return s;
        let L = '';
        rows.forEach((r, i) => {
          if (t < t0 + i * Number(fx.stagger)) return;
          L += textEl(`${r.rank}.`, { x, y: r.base, size, kind: 'heavy', fill: C.gold, stroke: BLACK, strokeW: sw, anchor: 'start' });
          const k = clamp01((t - r.tLocal) / Number(fx.type));
          if (k <= 0) return;
          const chars = [...r.text], m = Math.max(1, Math.ceil(k * chars.length));
          L += textEl(chars.slice(0, m).join(''), { x: x + numW + gapNum, y: r.base, size, kind: 'heavy', fill: C.white, stroke: BLACK, strokeW: sw, anchor: 'start' });
        });
        return s + (la >= 1 ? L : `<g opacity="${r2(la)}">${L}</g>`);
      },
    };
  },
};
