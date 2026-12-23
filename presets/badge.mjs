// Znacka (motion dizajn): zlatni disk sa brojem/znakom (Inter Black, navy), crni obris kao nalepnica, senka.
// Opciono: brojac (from -> to) uz prsten napretka, traka sa recju koja izleti iza diska (pill), „slot“ promena vrednosti
// (stara izlazi gore, nova ulazi odozdo; traka se uvuce, disk ide na novo mesto i raste), rafali cestica, puls u ritmu muzike,
// izlaz „whip“ (odleti ulevo). Za brze uvode (parodija clickbait-a): „60 DANA“, „1 TRIK“ -> „×3“.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeOutBack, easeInOut } from '../lib/motion.mjs';
import { beatPulse, gridOf, burst, shine } from '../lib/fxkit.mjs';

const BLACK = '#000000';

export default {
  name: 'badge',
  kind: 'overlay',
  doc: 'Zlatni disk sa brojem (Inter Black navy) + traka sa recju koja izleti iza diska; brojac sa prstenom, „slot“ promena vrednosti (npr. 1 -> ×3), rafali cestica, puls u ritmu (bpm, beat0), izlaz whip ulevo. Sidra su beats (indeksi u countAt/pillAt/rollAt/bursts).',
  params: {
    value: 'tekst u disku na pocetku, npr. "1" (ili count)', count: '[od, do] brojac, npr. [0, 60]', countAt: '[i, j] indeksi beats: pocetak i kraj brojanja',
    pill: 'rec na traci, npr. "DANA"', pillAt: 'indeks beat-a kad traka izleti', roll: 'nova vrednost, npr. "×3"', rollAt: 'indeks beat-a promene',
    rollTo: '{ x, y, scale } kuda disk ide pri promeni (podrazumevano centar, 1,15)', bursts: 'indeksi beats za rafal cestica',
    x: 'centar diska x (auto = cela znacka centrirana)', y: 'centar y (podrazumevano 368)', r: 'poluprecnik diska (podrazumevano 122)',
    enter: 'pop | spin', exit: 'whip (odleti ulevo) | none (nestaje na rezu)', bpm: 'tempo muzike za puls', beat0: 's prvog udarca u klipu',
  },
  defaults: { y: 368, r: 122, enter: 'pop', exit: 'whip', dur: 2, pos: 'fixed' },
  build(fx, ctx) {
    const R = Number(fx.r);
    const grid = gridOf(fx);
    const pillSize = Math.round(R * 0.74);
    const pillTw = fx.pill ? textWidth(fx.pill, pillSize, { kind: 'heavy' }) : 0;
    const pillH = Math.round(R * 1.06), gapIn = R * 0.28, padR = R * 0.42;
    const pillW = fx.pill ? R + gapIn + pillTw + padR : 0;          // od centra diska udesno
    const groupW = 2 * R + (fx.pill ? pillW - R : 0);
    const X = fx.x === 'auto' || fx.x == null ? 540 - groupW / 2 + R : Number(fx.x);
    const Y = Number(fx.y);
    const to = { x: 540, y: Y, scale: 1.15, ...(fx.rollTo || {}) };
    const id = 'bd' + Math.round(X + Y + R);
    const b = (i) => (i == null ? null : fx._beats?.[i] ?? null);
    const numSize = (str, rr) => {
      const s0 = rr * 1.22;
      const w = textWidth(str, s0, { kind: 'heavy' });
      return Math.min(s0, (rr * 1.5 / w) * s0);
    };
    const ring = R + 20;
    const rim = (fx.count ? ring + 5 : R + 4) * 1.05;           // disk (+ prsten) sa pulsom
    const ext = rim * (fx.roll ? Math.max(1, to.scale) : 1) + 4;
    const x0 = Math.min(X - ext, fx.roll ? to.x - ext : Infinity), x1 = Math.max(X + Math.max(ext, pillW + 10), fx.roll ? to.x + ext : -Infinity);
    return {
      posY: Y,
      boxes: [{ label: 'znacka', text: true, x: x0, y: Y - ext, w: x1 - x0, h: 2 * ext }],
      texts: [{ role: 'label', text: [fx.count ? String(fx.count[1]) : fx.value, fx.pill, fx.roll].filter(Boolean).join(' ') }],
      frame(t, dur) {
        const tg = (ctx.start || 0) + t;
        // ulaz
        const ke = clamp01(t / (fx.enter === 'spin' ? 0.46 : 0.34));
        if (ke <= 0) return '';
        let sc = fx.enter === 'spin' ? 0.35 + 0.65 * easeOutBack(ke, 1.6) : easeOutBack(ke, 1.9);
        let flip = fx.enter === 'spin' ? Math.cos((1 - easeOutSmooth(ke)) * Math.PI * 3) : 1;   // okret oko vertikalne ose
        let rot = fx.enter === 'spin' ? 0 : -28 * (1 - easeOutSmooth(ke));
        // „slot“ promena: disk ide na novo mesto i raste
        const tr = b(fx.rollAt);
        const kr = tr != null ? clamp01((t - tr) / 0.42) : 0;
        const km = easeOutBack(kr, 1.4);
        let cx = X + (to.x - X) * km, cy = Y + (to.y - Y) * km;
        sc *= 1 + (to.scale - 1) * km;
        // puls u ritmu + udar na promeni
        const pulse = beatPulse(tg, grid);
        const hit = tr != null && t >= tr ? Math.sin(Math.PI * clamp01((t - tr) / 0.22)) * 0.12 : 0;
        sc *= 1 + 0.05 * pulse + hit;
        // izlaz: whip ulevo
        let dx = 0, a = 1;
        if (fx.exit === 'whip') {
          const kw = easeIn(clamp01((t - (dur - 0.2)) / 0.2));
          dx = -kw * 1300; rot -= kw * 10; a = 1 - clamp01((kw - 0.7) / 0.3);
        }
        if (a <= 0) return '';
        cx += dx;
        let o = '';
        // traka iza diska (izleti udesno iz diska; uvuce se pri promeni)
        const tp = b(fx.pillAt);
        if (fx.pill && tp != null && t >= tp) {
          const kp = easeOutBack(clamp01((t - tp) / 0.36), 1.25) * (1 - easeInOut(clamp01((t - (tr ?? 1e9)) / 0.22)));
          if (kp > 0.001) {
            const px = cx + (pillW - R * 0.2) * (kp - 1);
            const py = cy - pillH / 2;
            o += `<defs><clipPath id="${id}pc"><rect x="${r2(cx)}" y="${r2(py - 20)}" width="${r2(pillW + 60)}" height="${r2(pillH + 40)}"/></clipPath></defs>`;
            o += `<g clip-path="url(#${id}pc)"><g transform="translate(${r2(px - cx)} 0)">`;
            o += `<rect x="${r2(cx + 8)}" y="${r2(py + 12)}" width="${r2(pillW)}" height="${pillH}" rx="${pillH / 2}" fill="#000" opacity="0.3"/>`;
            o += `<rect x="${r2(cx)}" y="${r2(py)}" width="${r2(pillW)}" height="${pillH}" rx="${pillH / 2}" fill="${C.navy}" stroke="${BLACK}" stroke-width="5"/>`;
            o += textEl(fx.pill, { x: cx + R + gapIn, y: cy + capHeight('heavy', pillSize) / 2, size: pillSize, kind: 'heavy', fill: C.white, anchor: 'start', stroke: BLACK, strokeW: pillSize * 0.05 });
            o += '</g></g>';
          }
        }
        // rafali cestica (ispod diska) i talas
        for (const bi of [].concat(fx.bursts || [])) {
          const tb = b(bi);
          if (tb == null || t < tb) continue;
          const tt = t - tb;
          o += burst(cx, cy, tt, { n: 36, speed: 1350 * sc, seed: bi + 3, life: 0.8, size: 16 });
          if (tt < 0.45) { const k = easeOutSmooth(tt / 0.45); o += `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(ring * sc * (1 + 0.9 * k))}" fill="none" stroke="${C.gold}" stroke-width="${r2(12 * (1 - k) + 1)}" opacity="${r2(1 - k)}"/>`; }
        }
        // disk
        const T = `translate(${r2(cx)} ${r2(cy)}) rotate(${r2(rot)}) scale(${r2(sc * flip * 1000) / 1000} ${r2(sc * 1000) / 1000})`;
        let d = `<defs><radialGradient id="${id}g" cx="-0.3" cy="-0.35" r="1.3"><stop offset="0" stop-color="${C['gold-light']}"/><stop offset="0.55" stop-color="${C.gold}"/><stop offset="1" stop-color="#B8892E"/></radialGradient><clipPath id="${id}dc"><circle cx="0" cy="0" r="${R - 4}"/></clipPath></defs>`;
        d += `<circle cx="10" cy="14" r="${R}" fill="#000" opacity="0.3"/>`;
        d += `<circle cx="0" cy="0" r="${R}" fill="url(#${id}g)" stroke="${BLACK}" stroke-width="7"/>`;
        // prsten napretka (brojac)
        const tc0 = b(fx.countAt?.[0]), tc1 = b(fx.countAt?.[1]);
        let kc = 1;
        if (fx.count && tc0 != null && tc1 != null) {
          kc = easeInOut(clamp01((t - tc0) / Math.max(0.1, tc1 - tc0)));
          const L = 2 * Math.PI * ring;
          d += `<circle cx="0" cy="0" r="${ring}" fill="none" stroke="${BLACK}" stroke-width="16" opacity="0.35"/>`;
          d += `<circle cx="0" cy="0" r="${ring}" fill="none" stroke="${C.cream}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${r2(L)}" stroke-dashoffset="${r2(L * (1 - kc))}" transform="rotate(-90)"/>`;
        }
        // vrednost (brojac ili tekst), „slot“ promena u maski diska
        const cur = fx.count ? String(Math.round(fx.count[0] + (fx.count[1] - fx.count[0]) * kc)) : String(fx.value ?? '');
        const ns = numSize(fx.count ? String(fx.count[1]) : cur, R);
        let inner = '';
        const slot = tr != null && t >= tr ? easeOutBack(clamp01((t - tr) / 0.3), 1.6) : 0;
        if (slot < 1) inner += `<g transform="translate(0 ${r2(-slot * R * 1.6)})">${textEl(cur, { x: 0, y: capHeight('heavy', ns) / 2, size: ns, kind: 'heavy', fill: C.navy })}</g>`;
        if (slot > 0 && fx.roll) { const ns2 = numSize(fx.roll, R); inner += `<g transform="translate(0 ${r2((1 - slot) * R * 1.6)})">${textEl(fx.roll, { x: 0, y: capHeight('heavy', ns2) / 2, size: ns2, kind: 'heavy', fill: C.navy })}</g>`; }
        // brojac: mali skok broja na svaku promenu
        d += `<g clip-path="url(#${id}dc)">${inner}</g>`;
        // sjaj preko diska kad brojac zavrsi i posle promene
        for (const ts of [tc1, tr]) if (ts != null) d += shine(`${id}s${Math.round(ts * 100)}`, `<circle cx="0" cy="0" r="${R}"/>`, { x: -R, y: -R, w: 2 * R, h: 2 * R }, (t - ts - 0.05) / 0.45);
        o += `<g transform="${T}">${d}</g>`;
        return a < 1 ? `<g opacity="${r2(a)}">${o}</g>` : o;
      },
    };
  },
};
