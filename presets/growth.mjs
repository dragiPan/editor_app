// Grafikon rasta „trostruko bolji/brzi rezultati“: stubovi izrastu brzo jedan za drugim (navy, poslednji zlatni),
// pa zlatna strelica sikne naviše preko njih (cik-cak kao berzanski grafikon) i prebaci vrh; iskre na vrhu strelice.
// Bez brojeva i osa. Za brze uvode (parodija clickbait-a); kratko trajanje (~0,8 s) je dovoljno.
import { C } from '../lib/brand.mjs';
import { r2, clamp01, easeOutSmooth, easeOutBack } from '../lib/motion.mjs';
import { burst } from '../lib/fxkit.mjs';

const BLACK = '#000000';

export default {
  name: 'growth',
  kind: 'overlay',
  doc: 'Grafikon rasta bez brojeva: stubovi (npr. 1, 2, 3) izrastu jedan za drugim, poslednji zlatni; zlatna cik-cak strelica sikne naviše i prebaci vrh. Za „trostruko bolje/brze“.',
  params: {
    x: 'levi rub (podrazumevano 300)', y: 'osnova stubova y (podrazumevano 1410)', w: 'sirina (podrazumevano 280)', h: 'visina najviseg stuba (podrazumevano 300)',
    bars: 'visine stubova (podrazumevano [1, 2, 3])', tip: '[dx, dy] koliko strelica prebaci gornji desni ugao (podrazumevano [70, -90])', dur: 's',
  },
  defaults: { x: 300, y: 1410, w: 280, h: 300, bars: [1, 2, 3], tip: [70, -90], dur: 0.8, pos: 'fixed' },
  build(fx) {
    const bars = fx.bars.map(Number);
    const mx = Math.max(...bars);
    const n = bars.length, gap = fx.w * 0.1, bw = (fx.w - gap * (n - 1)) / n;
    const X = fx.x, Y = fx.y, Hh = fx.h;
    // strelica: od dna levo, preko vrhova stubova (cik-cak), do vrha preko desnog ugla
    const pts = [[X - 10, Y - Hh * 0.12]];
    bars.forEach((b, i) => {
      const cx = X + i * (bw + gap) + bw / 2, top = Y - (b / mx) * Hh;
      pts.push([cx - bw * 0.15, top - 40]);
      if (i < n - 1) pts.push([cx + bw * 0.45, top - 10]);
    });
    pts.push([X + fx.w + fx.tip[0], Y - Hh + fx.tip[1]]);
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const d = 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L');
    const end = pts[pts.length - 1], prev = pts[pts.length - 2];
    const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 180 / Math.PI;
    const top = Math.min(...pts.map((p) => p[1])) - 34;   // glava strelice + obrub
    return {
      boxes: [{ label: 'grafikon', x: X - 30, y: top, w: fx.w + fx.tip[0] + 70, h: Y - top + 10 }],
      texts: [],
      frame(t) {
        let o = '';
        // stubovi: brzo, jedan za drugim, sa prebacivanjem
        bars.forEach((b, i) => {
          const k = clamp01((t - i * 0.07) / 0.28);
          if (k <= 0) return;
          const hh = (b / mx) * Hh * easeOutBack(k, 1.6);
          const bx = X + i * (bw + gap);
          const last = i === n - 1;
          o += `<rect x="${r2(bx + 8)}" y="${r2(Y - hh + 10)}" width="${r2(bw)}" height="${r2(Math.max(0, hh))}" rx="10" fill="#000" opacity="0.28"/>`;
          o += `<rect x="${r2(bx)}" y="${r2(Y - hh)}" width="${r2(bw)}" height="${r2(Math.max(0, hh))}" rx="10" fill="${last ? C.gold : C.navy}" stroke="${BLACK}" stroke-width="5"/>`;
        });
        // strelica sikne naviše
        const ka = easeOutSmooth(clamp01((t - 0.14) / 0.3));
        if (ka > 0) {
          const off = r2(L * (1 - ka));
          o += `<path d="${d}" fill="none" stroke="${BLACK}" stroke-width="30" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${r2(L)}" stroke-dashoffset="${off}"/>`;
          o += `<path d="${d}" fill="none" stroke="${C.gold}" stroke-width="18" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${r2(L)}" stroke-dashoffset="${off}"/>`;
          // glava strelice prati vrh linije
          let acc = 0, hx = pts[0][0], hy = pts[0][1], ha = ang;
          const want = L * ka;
          for (let i = 1; i < pts.length; i++) {
            if (acc + seg[i - 1] >= want) { const u = (want - acc) / seg[i - 1]; hx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u; hy = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u; ha = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180 / Math.PI; break; }
            acc += seg[i - 1];
          }
          const hs = ka >= 1 ? 1 + 0.25 * Math.max(0, 1 - (t - 0.44) / 0.2) : 1;
          o += `<g transform="translate(${r2(hx)} ${r2(hy)}) rotate(${r2(ha)}) scale(${r2(hs)})"><path d="M30 0L-26 -32L-14 0L-26 32Z" fill="${C.gold}" stroke="${BLACK}" stroke-width="6" stroke-linejoin="round"/></g>`;
          if (ka >= 1) o += burst(end[0], end[1], t - 0.44, { n: 22, speed: 900, seed: 4, life: 0.6, size: 12 });
        }
        return o;
      },
    };
  },
};
