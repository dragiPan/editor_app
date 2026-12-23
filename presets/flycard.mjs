// Fotografija koja uleti sa strane (zamah, nagib, prebacivanje pa slaganje), pa lebdi u mestu.
// Opciono: zlatni zraci iza (rotiraju), zaokruzen deo slike rukom (+ strelica i iskre) na beats[0],
// umnozavanje u N kopija (lepeza) na beats[1]. Za ubrzane, „clickbait“ uvode (parodija), ne za mirne delove.
import { C } from '../lib/brand.mjs';
import { photoFrame, loadPhoto } from './image.mjs';
import { r2, clamp01, easeIn, easeOutSmooth, easeOutBack } from '../lib/motion.mjs';
import { beatPulse, gridOf, burst, shine } from '../lib/fxkit.mjs';

const BLACK = '#000000';

/** Elipsa „rukom“: malo nakrivljena, ne zatvara se tacno (prebaci ~12 %). */
function handEllipse(cx, cy, rx, ry, turns = 1.12) {
  const pts = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI * 0.62 + (i / N) * Math.PI * 2 * turns;
    const wob = 1 + 0.05 * Math.sin(i * 0.37) + 0.06 * (i / N);
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob * (1 - 0.04 * (i / N))]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { d: 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L'), len };
}

/** Cetvorokraka iskra (zvezdica) velicine s. */
export function sparkle(x, y, s, fill = C.cream, rot = 0) {
  const k = s * 0.22;
  return `<path transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(rot)})" d="M0 ${-s}Q${k} ${-k} ${s} 0Q${k} ${k} 0 ${s}Q${-k} ${k} ${-s} 0Q${-k} ${-k} 0 ${-s}Z" fill="${fill}"/>`;
}

export default {
  name: 'flycard',
  kind: 'overlay',
  doc: 'Fotografija uleti sa strane (trag, nagib, prebacivanje, gnjecenje pri sletanju, rafal cestica), pa lebdi i pulsira u ritmu; zraci iza; na beats[0] naglasak (udar + sjaj preko slike, ili krug ako je zadat), na beats[1] kopije u lepezi.',
  params: {
    src: 'slika (obavezno)', crop: '"4:5" | [x,y,w,h]', x: 'centar x', y: 'centar y', w: 'sirina u px (podrazumevano 360)',
    from: 'right | left (odakle uleti)', tilt: 'nagib u mirovanju (stepeni)', float: 'px lebdenja (podrazumevano 10)',
    rays: 'true = zlatni zraci iza slike', circle: '{ cx, cy, rx, ry } u delovima slike (0-1): sta se zaokruzi na beats[0]', arrow: 'true = strelica ka krugu (sa leve strane)',
    clones: '[[dx, dy, rot], ...] kopije koje iskoce iza slike na beats[1]', exit: 'none (nestaje na rezu) | fly (odleti nazad)',
    inDur: 's uleta (podrazumevano 0,62; 0,3 = udar)', trail: 'true = trag (duhovi) pri uletu', bpm: 'tempo muzike za puls', beat0: 's prvog udarca u klipu',
  },
  defaults: { w: 360, x: 780, y: 1180, crop: '4:5', from: 'right', tilt: -5, float: 10, rays: true, exit: 'fly', dur: 3, pos: 'fixed' },
  build(fx, ctx) {
    const warns = [];
    const arGuess = Array.isArray(fx.crop) ? fx.crop[3] / fx.crop[2] : 1.25;
    const ph = loadPhoto(fx, ctx, fx.src, fx.crop, fx.w, fx.w * arGuess, warns);
    const w = fx.w, h = Math.round(w * ph.ar);
    const cx = fx.x, cy = fx.y, id = 'fly' + Math.round(cx + cy);
    const dir = fx.from === 'left' ? -1 : 1;
    const B = 12;   // okvir slike (photoFrame)
    const ix = cx - w / 2 + B, iy = cy - h / 2 + B, iw = w - 2 * B, ih = h - 2 * B;
    const card = photoFrame({ uri: ph.uri, cx, cy, w, h, id });
    const circ = fx.circle ? handEllipse(ix + fx.circle.cx * iw, iy + fx.circle.cy * ih, fx.circle.rx * iw, fx.circle.ry * ih) : null;
    const clones = Array.isArray(fx.clones) ? fx.clones : [];
    // strelica: od leve ivice kartice (spolja) ka levoj ivici kruga
    let arrow = null;
    if (circ && fx.arrow) {
      const ex = ix + (fx.circle.cx - fx.circle.rx) * iw - 10, ey = iy + fx.circle.cy * ih;
      // spolja, gore levo od kruga, luk na dole ka krugu
      const sx = cx - w / 2 - 140, sy = ey - 150;
      const mx = sx + 10, my = ey + 10;
      arrow = { d: `M${r2(sx)} ${r2(sy)}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}`, len: Math.hypot(ex - sx, ey - sy) * 1.15, ex, ey, ang: Math.atan2(ey - my, ex - mx) * 180 / Math.PI, sx, sy };
    }
    const ext = Math.abs(Math.sin((Math.abs(fx.tilt) + 3) * Math.PI / 180)) * h * 0.5 + fx.float + 6;
    const boxes = [{ label: 'slika', x: cx - w / 2 - ext, y: cy - h / 2 - ext, w: w + 2 * ext, h: h + 2 * ext }];
    if (arrow) boxes.push({ label: 'strelica', x: arrow.sx - 20, y: arrow.sy - 20, w: arrow.ex - arrow.sx + 40, h: arrow.ey - arrow.sy + 50 });
    for (const [dx, dy] of clones) boxes.push({ label: 'kopija', x: cx + dx - w / 2 - ext, y: cy + dy - h / 2 - ext, w: w + 2 * ext, h: h + 2 * ext });

    return {
      warn: warns.join(' · ') || null,
      boxes,
      texts: [],
      frame(t, dur) {
        const ED = Number(fx.inDur || 0.62);
        const grid = gridOf(fx);
        const tg = (ctx.start || 0) + t;
        const pose = (tt) => {
          const k = clamp01(tt / ED);
          const kx = easeOutBack(k, 1.15);                 // prebaci malo pa se slegne
          const ks = easeOutSmooth(k);
          const ko = fx.exit === 'fly' ? easeIn(clamp01((tt - (dur - 0.32)) / 0.32)) : 0;
          const offX = dir * ((1 - kx) * (1080 - (dir > 0 ? cx - w / 2 : 1080 - cx - w / 2) + 60) + ko * 900);
          const fl = clamp01((tt - ED) / 0.5);              // lebdenje se ukljuci posle sletanja
          const dx = offX + fl * Math.sin((2 * Math.PI * tt) / 2.7) * fx.float * 0.6;
          const dy = fl * Math.sin((2 * Math.PI * tt) / 1.75) * fx.float - ko * 120;
          const rot = fx.tilt + dir * 26 * (1 - ks) + fl * Math.sin((2 * Math.PI * tt) / 2.2) * 1.6 + dir * ko * 24;
          return { k, ko, dx, dy, rot, sc: 1.14 - 0.14 * ks };
        };
        const P = pose(t);
        if (P.k <= 0) return '';
        const { ko, dx, dy, rot } = P;
        // gnjecenje pri sletanju (squash & stretch), naglasak na beats[0], puls u ritmu
        const tl = t - ED;
        const sq = tl > 0 && tl < 0.35 ? 0.075 * Math.exp(-tl / 0.075) * Math.cos(tl * 42) : 0;
        const b0 = fx._beats?.[0];
        const emph = b0 != null && t >= b0 && t < b0 + 0.36 ? Math.sin(Math.PI * (t - b0) / 0.36) * 0.1 : 0;
        const pul = P.k >= 1 ? beatPulse(tg, grid) * 0.022 : 0;
        const sc = P.sc * (1 + emph + pul);
        const T = `translate(${r2(cx + dx)} ${r2(cy + dy)}) rotate(${r2(rot)}) scale(${r2(sc * (1 + sq) * 1000) / 1000} ${r2(sc * (1 - sq) * 1000) / 1000}) translate(${-cx} ${-cy})`;
        let o = '';
        // zraci iza: rotiraju, pojave se pri sletanju
        if (fx.rays) {
          const ra = clamp01((t - ED * 0.8) / 0.3) * (1 - ko);
          if (ra > 0) {
            const R = Math.max(w, h) * 0.95, n = 14, spin = t * 22;
            let rays = '';
            for (let i = 0; i < n; i++) {
              const a0 = ((i / n) * 360 + spin) * Math.PI / 180, a1 = a0 + (Math.PI / n) * 0.55;
              rays += `M${cx} ${cy}L${r2(cx + Math.cos(a0) * R)} ${r2(cy + Math.sin(a0) * R)}L${r2(cx + Math.cos(a1) * R)} ${r2(cy + Math.sin(a1) * R)}Z`;
            }
            o += `<defs><radialGradient id="${id}rg" cx="${cx}" cy="${cy}" r="${r2(R)}" gradientUnits="userSpaceOnUse"><stop offset="0.25" stop-color="${C.gold}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient></defs>`;
            o += `<g transform="translate(${r2(dx * 0.5)} ${r2(dy * 0.5)})" opacity="${r2(ra * (0.7 + 0.3 * beatPulse(tg, grid)))}"><path d="${rays}" fill="url(#${id}rg)"/></g>`;
          }
        }
        // kopije (lepeza) iza glavne slike
        const b1 = fx._beats?.[1];
        if (clones.length && b1 != null && t >= b1) {
          clones.forEach(([cdx, cdy, crot], i) => {
            const kc = clamp01((t - b1 - i * 0.07) / 0.34);
            if (kc <= 0) return;
            const e = easeOutBack(kc, 1.5);
            const ct = `translate(${r2(cx + dx + cdx * e)} ${r2(cy + dy + cdy * e)}) rotate(${r2(rot + (crot - fx.tilt) * e)}) scale(${r2((0.6 + 0.4 * e) * 1000) / 1000}) translate(${-cx} ${-cy})`;
            o += `<g transform="${ct}" opacity="${r2(Math.min(1, kc * 3))}"><rect x="${cx - w / 2 + 10}" y="${cy - h / 2 + 18}" width="${w}" height="${h}" rx="28" fill="#000" opacity="0.28"/>${card}</g>`;
          });
        }
        let inner = `<rect x="${cx - w / 2 + 12}" y="${cy - h / 2 + 22}" width="${w}" height="${h}" rx="28" fill="#000" opacity="0.32"/>` + card;
        // krug rukom + strelica + iskre
        if (circ && b0 != null && t >= b0) {
          const kd = easeOutSmooth(clamp01((t - b0) / 0.38));
          const off = r2(circ.len * (1 - kd));
          inner += `<path d="${circ.d}" fill="none" stroke="${BLACK}" stroke-width="17" stroke-linecap="round" stroke-dasharray="${r2(circ.len)}" stroke-dashoffset="${off}" opacity="0.55"/>`;
          inner += `<path d="${circ.d}" fill="none" stroke="${C.gold}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${r2(circ.len)}" stroke-dashoffset="${off}"/>`;
          if (arrow) {
            const ka = easeOutSmooth(clamp01((t - b0 - 0.18) / 0.3));
            if (ka > 0) {
              const aoff = r2(arrow.len * (1 - ka));
              inner += `<path d="${arrow.d}" fill="none" stroke="${BLACK}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${r2(arrow.len)}" stroke-dashoffset="${aoff}" opacity="0.55"/>`;
              inner += `<path d="${arrow.d}" fill="none" stroke="${C.gold}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${r2(arrow.len)}" stroke-dashoffset="${aoff}"/>`;
              const kh = easeOutBack(clamp01((t - b0 - 0.42) / 0.22), 2);
              if (kh > 0) inner += `<g transform="translate(${r2(arrow.ex)} ${r2(arrow.ey)}) rotate(${r2(arrow.ang)}) scale(${r2(kh)})"><path d="M8 0L-34 -26L-26 0L-34 26Z" fill="${C.gold}" stroke="${BLACK}" stroke-opacity="0.55" stroke-width="5" stroke-linejoin="round"/></g>`;
            }
          }
          // iskre na krugu (trepere)
          const sp = [[0.18, -0.55, 26, 0.25], [0.82, 0.1, 20, 0.4], [-0.7, 0.62, 16, 0.55]];
          for (const [ax, ay, s, d0] of sp) {
            const tt = t - b0 - d0;
            if (tt <= 0) continue;
            const pulse = Math.max(0, Math.sin(Math.min(1, tt / 0.45) * Math.PI)) * (tt < 0.45 ? 1 : 0) + (tt >= 0.45 ? 0.55 + 0.45 * Math.sin(tt * 7 + s) : 0);
            if (pulse <= 0.02) continue;
            const px = ix + (fx.circle.cx + ax * fx.circle.rx) * iw, py = iy + (fx.circle.cy + ay * fx.circle.ry) * ih;
            inner += sparkle(px, py, s * pulse, C.cream, tt * 90);
          }
        }
        // trag pri uletu: duhovi na ranijim polozajima
        if (fx.trail !== false && P.k < 1) {
          for (let i = 3; i >= 1; i--) {
            const G = pose(t - i * 0.028);
            if (G.k <= 0) continue;
            o += `<g opacity="${r2(0.32 / i)}" transform="translate(${r2(cx + G.dx)} ${r2(cy + G.dy)}) rotate(${r2(G.rot)}) scale(${r2(G.sc * 1000) / 1000}) translate(${-cx} ${-cy})"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="28" fill="${C.cream}"/></g>`;
          }
        }
        // sjaj preko slike na naglasak (kad nema kruga)
        if (!circ && b0 != null) inner += shine(`${id}sh`, `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="20"/>`, { x: ix, y: iy, w: iw, h: ih }, (t - b0 - 0.02) / 0.5, { opacity: 0.6, width: 0.3 });
        o += `<g transform="${T}">${inner}</g>`;
        // rafal cestica pri sletanju i na kopijama
        if (tl >= 0) o += burst(cx + dx - w * 0.15, cy + dy, tl, { n: 30, speed: 1200, seed: 5, life: 0.75, size: 14 });
        if (b1 != null && t >= b1) o += burst(cx + dx, cy + dy - h * 0.2, t - b1, { n: 30, speed: 1200, seed: 9, life: 0.75, size: 12 });
        return o;
      },
    };
  },
};
