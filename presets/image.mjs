// Fotografija na tacnom mestu u kadru (npr. iznad ruke koja pokazuje): krem okvir kao odstampana slika, blag nagib,
// ulaz iz zamucenja sa slaganjem (bez odskakanja), opciona oznaka (pilula). Licne fotografije se ne menjaju (glavni fajl 9.3).
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { resolveCrop } from './card.mjs';
import { textEl, textWidth, capHeight, r2, fxIn, wrapIn } from '../lib/motion.mjs';

export function photoFrame({ uri, cx, cy, w, h, id, label, labelAt = 'bottom', border = 12 }) {
  const x = cx - w / 2, y = cy - h / 2;
  let s = `<defs><clipPath id="${id}c"><rect x="${r2(x + border)}" y="${r2(y + border)}" width="${r2(w - 2 * border)}" height="${r2(h - 2 * border)}" rx="20"/></clipPath></defs>`;
  s += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="28" fill="${C.cream}"/>`;
  s += `<image href="${uri}" x="${r2(x + border)}" y="${r2(y + border)}" width="${r2(w - 2 * border)}" height="${r2(h - 2 * border)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}c)"/>`;
  if (label) {
    const size = Math.max(28, Math.round(w / 11)), lw = textWidth(label, size, { kind: 'body', weight: 500, letterSpacing: 0.08 }) + size * 1.2, lh = Math.round(size * 1.85);
    const ly = labelAt === 'top' ? y + border + 16 : y + h - border - 16 - lh;
    s += `<rect x="${r2(cx - lw / 2)}" y="${r2(ly)}" width="${r2(lw)}" height="${lh}" rx="${lh / 2}" fill="${C.navy}" opacity="0.85"/>`;
    s += textEl(label, { x: cx + size * 0.04, y: ly + lh / 2 + capHeight('body', size) / 2, size, kind: 'body', fill: C['gold-light'], letterSpacing: 0.08 });
  }
  return s;
}

export function loadPhoto(fx, ctx, src, crop, w, h, warns) {
  const file = ctx.resolveSrc(src);
  const c = resolveCrop(file, crop, ctx, warns);
  const p = ctx.prepareImage(file, { crop: c, box: [w, h] });
  if (p.srcW < w * 0.8) warns.push(`${src}: mala slika (${p.srcW} px za ${Math.round(w)} px prikaza)`);
  return { uri: `data:image/jpeg;base64,${readFileSync(p.file).toString('base64')}`, ar: p.srcH / p.srcW };
}

const DIRS = { up: [0, 60], down: [0, -60], left: [70, 0], right: [-70, 0], scale: [0, 0] };

export default {
  name: 'image',
  kind: 'overlay',
  doc: 'Fotografija na tacnom mestu (x, y, w): krem okvir, blag nagib, ulaz iz zamucenja; oznaka PRE/POSLE i sl. Za slike uz gest (pokazivanje rukom) ili pored glave.',
  params: {
    src: 'slika (obavezno)', x: 'centar x u px (podrazumevano 540)', y: 'centar y u px (podrazumevano 420)', w: 'sirina u px (podrazumevano 300)',
    crop: '"4:5" (podrazumevano) | "1:1" | "9:16" | [x,y,w,h]', tilt: 'nagib u stepenima, npr. -4 ili 3 (podrazumevano 0)',
    label: 'oznaka na slici, npr. „Pre“ (velikim slovima)', labelAt: 'bottom | top', from: 'up | down | left | right | scale (odakle ulazi)',
    delay: 's kasnjenja ulaza (za drugu sliku u paru)', dur: 's', allowFace: 'true = sme preko lica',
    plain: 'true = domaci stil: samo slika, bez okvira, nagiba i animacije (pojavi se i nestane na rezu)',
  },
  defaults: { x: 540, y: 420, w: 300, crop: '4:5', tilt: 0, from: 'up', delay: 0, dur: 2.5, pos: 'fixed' },
  build(fx, ctx) {
    const warns = [];
    const arGuess = { '4:5': 1.25, '1:1': 1, '9:16': 16 / 9 }[fx.crop] || 1.25;
    const ph = loadPhoto(fx, ctx, fx.src, fx.crop, fx.w, fx.w * arGuess, warns);
    const w = fx.w, h = Math.round(w * ph.ar);
    const id = 'im' + Math.round(fx.x + fx.y + w);
    const [ox, oy] = DIRS[fx.from] || DIRS.up;
    const label = fx.label ? String(fx.label).toUpperCase() : null;
    const ext = Math.abs(Math.sin((fx.tilt * Math.PI) / 180)) * h * 0.5;
    return {
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'slika', x: fx.x - w / 2 - ext, y: fx.y - h / 2 - ext, w: w + 2 * ext, h: h + 2 * ext }],
      texts: label ? [{ role: 'label', text: label }] : [],
      frame(t, dur) {
        if (fx.plain) return `<image href="${ph.uri}" x="${r2(fx.x - w / 2)}" y="${r2(fx.y - h / 2)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
        const st = fxIn(t, dur, { delay: fx.delay, inDur: 0.55, from: fx.from === 'scale' ? 0.8 : 0.96, rise: 0, blur: 12, outDur: 0.3, outTo: 1.04 });
        if (st.a <= 0) return '';
        const k = st.k;
        const dx = r2((1 - k) * ox), dy = r2((1 - k) * oy);
        const tilt = r2(fx.tilt * (0.4 + 0.6 * k));            // nagib se slegne do zadatog
        const inner = photoFrame({ uri: ph.uri, cx: fx.x, cy: fx.y, w, h, id, label, labelAt: fx.labelAt });
        return `<g transform="translate(${dx} ${dy})">${wrapIn(inner, st, { cx: fx.x, cy: fx.y, id, tilt })}</g>`;
      },
    };
  },
};
