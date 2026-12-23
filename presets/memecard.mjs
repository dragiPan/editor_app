// Mem format („Ajde, nećeš da umreš“): slika pri dnu kadra (ravna, bez okvira) i natpis iznad nje
// (Inter Black, beli sa crnim obrubom, odluka vlasnika 02. 12. 2026). Bez animacija (odluka vlasnika 08. 12. 2026):
// kartica se pojavi i nestane na rezu. Opciono `flash`: kartica prati DaVinci flash tranziciju snimka ispod sebe
// (tabela izmerena iz snimka po frejmu), pa izbledi/vrati se tačno kao snimak; `fadeOut` za mek kraj.
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { imageInfo, cropFor } from '../lib/imgscan.mjs';
import { textEl, textWidth, capHeight, r2, clamp01 } from '../lib/motion.mjs';
import { FPS } from '../lib/util.mjs';

const BLACK = '#000000';

// red tabele za frejm f: [frejm, udeo kartice, udeo drugog kadra, dodata belina 0-255 (RGB pun opseg)]
function flashRow(rows, f) {
  if (!rows?.length) return null;
  if (f < rows[0][0]) return rows[0][1] >= 0.5 ? null : [f, 0, 1, 0];
  const last = rows[rows.length - 1];
  if (f > last[0]) return last[1] >= 0.5 ? null : [f, 0, 1, 0];
  return rows.find((r) => r[0] === f) || null;
}

export default {
  name: 'memecard',
  kind: 'overlay',
  doc: 'Mem: slika pri dnu kadra (ravna, bez okvira) + natpis iznad (Inter Black, crni obrub). Bez animacija; opciono prati flash tranziciju snimka (flash) ili meko nestane (fadeOut).',
  params: {
    src: 'slika (obavezno)', text: 'natpis iznad slike, npr. „Brza hrana“ (obavezno; ide velikim slovima)',
    y: 'centar slike y (podrazumevano 1420)', w: 'sirina slike u px (podrazumevano 820)', h: 'visina slike u px (podrazumevano 500)',
    focus: '[fx, fy] 0-1: tacka slike koja ostaje u isecku (podrazumevano [0.5, 0.5])', crop: '[x, y, w, h] u px slike (umesto focus)',
    size: 'velicina natpisa (podrazumevano 84)', gap: 'razmak natpis-slika u px (podrazumevano 26)',
    flash: 'tabela [[frejm, udeo kartice, udeo drugog kadra, belina 0-255], ...] izmerena iz snimka (DaVinci flash)',
    fadeOut: 's mekog nestajanja na kraju (podrazumevano 0 = nestaje na rezu)', dur: 's',
  },
  defaults: { y: 1420, w: 820, h: 500, size: 84, gap: 26, fadeOut: 0, dur: 1.1, pos: 'fixed', allowFace: false },
  build(fx, ctx) {
    const warns = [];
    const w = Number(fx.w), h = Number(fx.h), cx = 540, cy = Number(fx.y);
    const file = ctx.resolveSrc(fx.src);
    let crop = fx.crop;
    if (!Array.isArray(crop)) {
      const info = imageInfo(file), foc = fx.focus || [0.5, 0.5];
      crop = cropFor(info.w, info.h, w / h, null, [foc[0] * info.w, foc[1] * info.h]).crop;
    }
    const prep = ctx.prepareImage(file, { crop, box: [w, h] });
    if (prep.srcW < w * 0.8) warns.push(`${fx.src}: mala slika (${prep.srcW} px za ${w} px prikaza)`);
    const uri = `data:image/jpeg;base64,${readFileSync(prep.file).toString('base64')}`;
    const id = 'mc' + Math.round((ctx.start ?? 0) * FPS);

    // natpis: jedan red ako stane bez velikog smanjivanja, inace dva reda
    const text = String(fx.text).toUpperCase();
    const maxW = 790, base = Number(fx.size);
    let lines = [text], size = base;
    while (size > 50 && textWidth(text, size, { kind: 'heavy' }) > maxW) size -= 2;
    if (size < base * 0.8 && text.includes(' ')) {
      const ws = text.split(' '), half = Math.ceil(ws.length / 2);
      lines = [ws.slice(0, half).join(' '), ws.slice(half).join(' ')];
      size = base;
      while (size > 50 && Math.max(...lines.map((l) => textWidth(l, size, { kind: 'heavy' }))) > maxW) size -= 2;
    }
    const cap = capHeight('heavy', size), lineH = Math.round(size * 1.04), sw = Math.max(7, size * 0.08);
    const imgTop = cy - h / 2;
    const lastBase = imgTop - Number(fx.gap);
    const bases = lines.map((_, i) => lastBase - (lines.length - 1 - i) * lineH);
    const textTop = bases[0] - cap;
    const textW = Math.max(...lines.map((l) => textWidth(l, size, { kind: 'heavy' })));

    let card = `<defs><clipPath id="${id}c"><rect x="${r2(cx - w / 2)}" y="${r2(imgTop)}" width="${w}" height="${h}"/></clipPath></defs>`;
    card += `<image href="${uri}" x="${r2(cx - w / 2)}" y="${r2(imgTop)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}c)"/>`;
    lines.forEach((ln, i) => { card += textEl(ln, { x: cx, y: bases[i], size, kind: 'heavy', fill: C.white, stroke: BLACK, strokeW: sw }); });

    return {
      warn: warns.join(' · ') || null,
      boxes: [
        { label: 'slika', x: cx - w / 2, y: imgTop, w, h },
        { label: 'natpis', text: true, x: cx - textW / 2 - sw, y: textTop - sw, w: textW + 2 * sw, h: bases[bases.length - 1] - textTop + 2 * sw },
      ],
      texts: [{ role: 'keyword', text: fx.text }],
      frame(t, dur) {
        const fo = Number(fx.fadeOut) || 0;
        let a = fo > 0 ? 1 - clamp01((t - (dur - fo)) / fo) : 1;
        // flash: snimak = own·kadar + other·drugi kadar + belina; kartica dobija istu belinu i isto bledi
        // (providnost own/(own+other), boja (own+other)·RGB + belina)
        const row = flashRow(fx.flash, Math.round(((ctx.start ?? 0) + t) * FPS));
        if (row) {
          const [, own, other, white] = row;
          if (own <= 0.003) return '';
          const k = own + other;
          a *= own / k;
          if (a <= 0.003) return '';
          const d = Math.round(white / 255 * 1000) / 1000, kk = Math.round(k * 1000) / 1000;
          const m = `${kk} 0 0 0 ${d} 0 ${kk} 0 0 ${d} 0 0 ${kk} 0 ${d} 0 0 0 1 0`;
          return `<defs><filter id="${id}f" x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${m}"/></filter></defs><g opacity="${Math.round(a * 1000) / 1000}" filter="url(#${id}f)">${card}</g>`;
        }
        if (a <= 0.003) return '';
        return a >= 1 ? card : `<g opacity="${Math.round(a * 1000) / 1000}">${card}</g>`;
      },
    };
  },
};
