// Slika (omot knjige, snimak ekrana, fotografija) u kartici sa radiusom; opciono natpis ispod.
// Slika se sama ispravlja (EXIF rotacija), opciono isece (crop) i smanji na velicinu prikaza (brz render).
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { imageInfo, cropFor } from '../lib/imgscan.mjs';
import { textEl, fitText, capHeight, r2, fxIn, wrapIn } from '../lib/motion.mjs';

/** Isecanje: [x,y,w,h] u px uspravne slike, ili "4:5" | "1:1" | "9:16" (iz analize slike, glava u kadru). */
export function resolveCrop(file, crop, ctx, warns) {
  if (!crop) return null;
  if (Array.isArray(crop)) return crop;
  const scan = ctx.imageScan?.(file);
  if (scan?.crops?.[crop]) return scan.crops[crop].crop;
  const info = imageInfo(file);
  const a = { '4:5': 4 / 5, '1:1': 1, '9:16': 9 / 16, '3:4': 3 / 4, '16:9': 16 / 9 }[crop];
  if (!a) throw new Error(`nepoznat crop "${crop}" (4:5, 1:1, 9:16, 3:4, 16:9 ili [x,y,w,h])`);
  warns.push(`crop "${crop}" bez analize slike (centrirano); pokreni: node rkv.mjs img <klip>`);
  return cropFor(info.w, info.h, a, null, null).crop;
}

export default {
  name: 'card',
  kind: 'overlay',
  doc: 'Slika u kartici (krem okvir, radius 32), fit contain, sa mekim ulazom; opciono natpis ispod. Za omote knjiga, snimke ekrana, fotografije.',
  params: {
    src: 'putanja slike: relativno na klip (npr. assets/Before.jpg) ili na koren (assets/knjige/...) (obavezno)',
    caption: 'natpis ispod slike, kratko (opciono)',
    crop: '"4:5" | "1:1" | "9:16" (iz analize slike, glava u kadru) ili [x, y, w, h] u px slike (opciono)',
    pos: 'auto | center | top | broj (y centra)',
    maxW: 'najveca sirina slike u px (podrazumevano 600)',
    maxH: 'najveca visina slike u px (podrazumevano 820)',
    frame: 'cream | white | navy-light (podrazumevano cream)',
    allowFace: 'true = namerni cutaway preko lica (velika slika u centru); inace auto raspored izbegava lice',
    dur: 's',
  },
  defaults: { pos: 'auto', maxW: 600, maxH: 820, frame: 'cream', dur: 3 },
  shrink: (fx) => (fx.maxH > 300 ? { ...fx, maxH: Math.round(fx.maxH * 0.9), maxW: Math.round(fx.maxW * 0.9) } : null),
  build(fx, ctx) {
    const warns = [];
    const file = ctx.resolveSrc(fx.src);
    const crop = resolveCrop(file, fx.crop, ctx, warns);
    const prep = ctx.prepareImage(file, { crop, box: [fx.maxW, fx.maxH] });
    const kFit = Math.min(fx.maxW / prep.srcW, fx.maxH / prep.srcH);
    const k = Math.min(kFit, 1.35);
    const w = Math.round(prep.srcW * k), h = Math.round(prep.srcH * k);
    if (kFit > 1.05) warns.push(`slika je mala (${prep.srcW}×${prep.srcH}); uvecana ${k.toFixed(2)}×${kFit > 1.35 ? ' (ogranicen na 1,35×)' : ''} — nadji vecu (asset book/image)`);
    const buf = readFileSync(prep.file);
    const pad = 20;
    const frameColor = C[fx.frame] || C.cream;
    const capFit = fx.caption ? fitText(fx.caption, { kind: 'body', weight: 500, maxW: Math.max(w - 24, 520), maxSize: 46, minSize: 36, maxLines: 2, lineH: 1.25 }) : null;
    const capH = capFit ? capHeight('body', capFit.size) + (capFit.lines.length - 1) * capFit.lineH + 28 + 24 : 0;
    const capW = capFit ? Math.max(...capFit.lines.map((l) => l.w)) + 48 : 0;
    const cw = Math.max(w, capW) + 2 * pad, ch = h + 2 * pad + capH;
    const ix = 540 - w / 2;                 // slika centrirana u kartici
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'top' ? 260 + ch / 2 : 800;
    const x = 540 - cw / 2, y = cy - ch / 2;
    const uri = `data:image/jpeg;base64,${buf.toString('base64')}`;
    const textColor = fx.frame === 'navy-light' ? C.cream : C.navy;
    const id = 'c' + Math.abs(hashStr(fx.src + w + h)).toString(36);
    return {
      posY: cy,
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'kartica', x, y, w: cw, h: ch }, ...(capFit ? [{ label: 'natpis', text: true, x: 540 - w / 2, y: y + pad + h + 20, w, h: capH - 20 }] : [])],
      texts: capFit ? [{ role: 'caption', text: fx.caption }] : [],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.55, from: 1.06, rise: 24, blur: 14, outDur: 0.3, outTo: 1.03 });
        let s = `<defs><clipPath id="${id}"><rect x="${r2(ix)}" y="${r2(y + pad)}" width="${w}" height="${h}" rx="20"/></clipPath></defs>`;
        let g = '';
        g += `<rect x="${r2(x)}" y="${r2(y)}" width="${cw}" height="${r2(ch)}" rx="32" fill="${frameColor}"/>`;
        g += `<image href="${uri}" x="${r2(ix)}" y="${r2(y + pad)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
        if (capFit) capFit.lines.forEach((l, i) => { g += textEl(l.text, { x: 540, y: y + pad + h + 28 + capHeight('body', capFit.size) + i * capFit.lineH, size: capFit.size, kind: 'body', fill: textColor }); });
        return s + wrapIn(g, st, { cx: 540, cy, id, tilt: fx.tilt || 0 });
      },
    };
  },
};

function hashStr(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }
