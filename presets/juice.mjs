// Racunica u slikama: N pomorandzi -> jedna casa soka, pa pored nje jos M-1 punih casa (M casa dnevno).
// Navy panel na grudima (izmedju lica i titlova). Ilustracije: pomorandza i casa (prirodne boje voca, izuzetak od palete
// kao predmet iz stvarnosti). Faze idu na beats: [pomorandze, u casu, ostale case].
import { C } from '../lib/brand.mjs';
import { r2, clamp01, easeIn, easeInOut, easeOutSmooth, easeOutBack } from '../lib/motion.mjs';

const ORANGE = { light: '#FFC061', mid: '#F5921E', dark: '#D46A0A', leaf: '#4F8A3B', juice: '#F7A21B', juiceTop: '#FFC867' };

export function orangeSvg(cx, cy, r, id) {
  return `<g><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="url(#${id}og)"/>`
    + `<ellipse cx="${r2(cx - r * 0.32)}" cy="${r2(cy - r * 0.36)}" rx="${r2(r * 0.28)}" ry="${r2(r * 0.17)}" fill="#fff" opacity="0.35" transform="rotate(-30 ${r2(cx - r * 0.32)} ${r2(cy - r * 0.36)})"/>`
    + `<ellipse cx="${r2(cx + r * 0.22)}" cy="${r2(cy - r * 0.98)}" rx="${r2(r * 0.3)}" ry="${r2(r * 0.13)}" fill="${ORANGE.leaf}" transform="rotate(-24 ${r2(cx + r * 0.22)} ${r2(cy - r * 0.98)})"/>`
    + `<circle cx="${r2(cx)}" cy="${r2(cy - r * 0.86)}" r="${r2(r * 0.07)}" fill="#7A4A12"/></g>`;
}

function glassSvg(cx, by, h, fill, id) {
  const wt = h * 0.74, wb = h * 0.56;
  const pts = `${r2(cx - wt / 2)},${r2(by - h)} ${r2(cx + wt / 2)},${r2(by - h)} ${r2(cx + wb / 2)},${r2(by)} ${r2(cx - wb / 2)},${r2(by)}`;
  const lvl = by - h * 0.92 * clamp01(fill);
  let s = `<clipPath id="${id}"><polygon points="${pts}"/></clipPath>`;
  s += `<polygon points="${pts}" fill="#FFFFFF" opacity="0.10"/>`;
  if (fill > 0.01) s += `<g clip-path="url(#${id})"><rect x="${r2(cx - wt)}" y="${r2(lvl)}" width="${r2(wt * 2)}" height="${r2(by - lvl + 2)}" fill="${ORANGE.juice}"/><rect x="${r2(cx - wt)}" y="${r2(lvl)}" width="${r2(wt * 2)}" height="${r2(Math.max(3, h * 0.05))}" fill="${ORANGE.juiceTop}"/></g>`;
  s += `<polygon points="${pts}" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linejoin="round" opacity="0.95"/>`;
  s += `<line x1="${r2(cx - wt / 2 + 12)}" y1="${r2(by - h + 14)}" x2="${r2(cx - wb / 2 + 10)}" y2="${r2(by - 16)}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.35"/>`;
  return s;
}

export default {
  name: 'juice',
  kind: 'overlay',
  doc: 'Racunica u slikama: N pomorandzi uleti u casu, pa pored te case iskoci jos M-1 punih (npr. 4 case dnevno). Navy panel izmedju lica i titlova; beats: [pomorandze, u casu, ostale case].',
  params: { n: 'pomorandzi po casi (podrazumevano 4)', m: 'casa dnevno (podrazumevano 4)', top: 'gornja ivica panela (podrazumevano 1212)', h: 'visina panela (podrazumevano 226)', dur: 's' },
  defaults: { n: 4, m: 4, dur: 6, pos: 'center' },
  build(fx) {
    const n = fx.n || 4, m = fx.m || 4;
    // jedan red, panel izmedju brade i titlova (y 1212-1440): sve faze se smenjuju u istom redu
    const top = Number(fx.top) || 1212, H = Number(fx.h) || 226, W = 800;
    const cy = top + H / 2;
    const id = 'ju';
    return {
      posY: cy,
      boxes: [{ label: 'panel', text: true, x: 540 - W / 2, y: top, w: W, h: H }],
      texts: [],
      frame(t, dur) {
        const b = fx._beats || [];
        const b0 = b[0] ?? 0.1, b1 = b[1] ?? 1.2, b2 = b[2] ?? 2.6;
        const kOut = easeIn(clamp01((t - (dur - 0.3)) / 0.3));
        const kP = easeOutSmooth(clamp01((t - b0 + 0.12) / 0.35));
        if (kP <= 0 || kOut >= 1) return '';
        let o = `<defs><radialGradient id="${id}og" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="${ORANGE.light}"/><stop offset="0.55" stop-color="${ORANGE.mid}"/><stop offset="1" stop-color="${ORANGE.dark}"/></radialGradient>`
          + `<filter id="${id}sh" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#000" flood-opacity="0.3"/></filter></defs>`;
        o += `<g opacity="${r2(Math.min(1, kP * 1.5) * (1 - kOut))}" transform="translate(540 ${cy}) scale(${r2((0.9 + 0.1 * kP) * 1000) / 1000}) translate(-540 ${-cy})">`;
        o += `<rect x="${540 - W / 2}" y="${top}" width="${W}" height="${H}" rx="40" fill="${C.navy}" opacity="0.9" filter="url(#${id}sh)"/>`;
        const rowY = cy, gH = 150, gBase = cy + gH / 2;
        // faza 1-2: pomorandze levo, strelica, casa desno; na b1 pomorandze uleću u casu
        const gx0 = 780, GAP = 165;
        for (let i = 0; i < n; i++) {
          const ox = 190 + i * 106;
          const ki = easeOutBack(clamp01((t - b0 - i * 0.1) / 0.38), 1.6);
          if (ki <= 0) continue;
          const kf = easeInOut(clamp01((t - b1 - i * 0.14) / 0.42));
          const x = ox + (gx0 - ox) * kf, y = rowY - Math.sin(Math.PI * kf) * 70 - kf * 40;
          const r = 46 * ki * (1 - 0.75 * kf);
          if (kf < 0.98 && r > 0.5) o += orangeSvg(x, y, r, id);
        }
        const ka = easeOutSmooth(clamp01((t - b0 - n * 0.1) / 0.3)) * (1 - easeInOut(clamp01((t - b1) / 0.3)));
        if (ka > 0.01) o += `<g opacity="${r2(ka)}"><path d="M600 ${r2(rowY)} L676 ${r2(rowY)} M656 ${r2(rowY - 18)} L678 ${r2(rowY)} L656 ${r2(rowY + 18)}" stroke="${C['gold-light']}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        // casa koja se napunila ostaje na mestu (desno) do kraja; na b2 dobija malu pomorandzu kao i ostale
        const kg = easeOutBack(clamp01((t - b0 - n * 0.1 - 0.05) / 0.38), 1.5);
        const mini = (gx, k) => (k > 0 ? orangeSvg(gx + 46, gBase - gH - 2, 22 * Math.min(1, k), id) : '');
        if (kg > 0) {
          const fill = clamp01((t - b1 - 0.2) / (0.14 * n + 0.4));
          const bump = t > b2 ? 1 + 0.08 * Math.sin(Math.PI * clamp01((t - b2) / 0.25)) : 1;
          o += `<g transform="translate(${gx0} ${gBase}) scale(${r2(kg * bump * 1000) / 1000}) translate(${-gx0} ${-gBase})">${glassSvg(gx0, gBase, gH, fill, id + 'c0')}${mini(gx0, easeOutBack(clamp01((t - b2) / 0.35), 1.8))}</g>`;
        }
        // faza 3: jos m-1 punih casa iskace levo od nje, jedna za drugom (zdesna nalevo), i ostaju do kraja
        if (t >= b2) {
          for (let j = 0; j < m - 1; j++) {
            const kj = easeOutBack(clamp01((t - b2 - 0.12 - j * 0.12) / 0.4), 1.6);
            if (kj <= 0) continue;
            const gx = gx0 - (j + 1) * GAP;
            o += `<g transform="translate(${gx} ${gBase}) scale(${r2(kj)}) translate(${-gx} ${-gBase})">${glassSvg(gx, gBase, gH, 1, `${id}c${j + 1}`)}${mini(gx, kj)}</g>`;
          }
        }
        return o + '</g>';
      },
    };
  },
};
