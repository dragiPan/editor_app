// Pre/posle: dve licne fotografije (originalne, osoba se ne iseca; kadrirano 4:5 sa glavom u kadru, glavni fajl 9.3).
// split: dva panela jedan pored drugog (posle ulazi malo kasnije); slide: jedan panel, „posle“ se otkriva zlatnom linijom.
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { resolveCrop } from './card.mjs';
import { fxIn, wrapIn, phase, rise, textEl, textWidth, capHeight, r2, easeInOut, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'beforeafter',
  kind: 'overlay',
  doc: 'Pre/posle: dve fotografije u panelima 4:5 (glava u kadru), oznake PRE/POSLE; split (jedna pored druge) ili slide (otkrivanje linijom).',
  params: {
    before: 'slika „pre“ (npr. assets/Before.jpg) (obavezno)',
    after: 'slika „posle“ (obavezno)',
    mode: 'split | slide (podrazumevano split)',
    labels: 'oznake, podrazumevano ["Pre", "Posle"]',
    crop: 'isecanje obe slike: "4:5" (podrazumevano) | "1:1" | "9:16"; ili cropBefore / cropAfter posebno ([x,y,w,h])',
    afterAt: 'sidro kad ulazi „posle“ (quote/cue/t); inace afterDelay',
    afterDelay: 's posle pocetka (podrazumevano 0,8)',
    pos: 'auto | center | broj (y centra)',
    allowFace: 'true = namerno preko lica (cutaway)',
    dur: 's (podrazumevano 4)',
  },
  defaults: { mode: 'split', labels: ['Pre', 'Posle'], crop: '4:5', afterDelay: 0.8, pos: 'auto', dur: 4, scale: 1 },
  shrink: (fx) => (fx.scale > 0.62 ? { ...fx, scale: +(fx.scale * 0.9).toFixed(3) } : null),
  build(fx, ctx) {
    const warns = [];
    const slide = fx.mode === 'slide';
    const s = fx.scale || 1;
    const pw = Math.round((slide ? 600 : 396) * s), ar = { '4:5': 5 / 4, '1:1': 1, '9:16': 16 / 9 }[fx.crop] || 5 / 4;
    const ph = Math.round(pw * ar);
    const gap = 24;
    const prep = (src, crop) => {
      const file = ctx.resolveSrc(src);
      const c = resolveCrop(file, crop || fx.crop, ctx, warns);
      const p = ctx.prepareImage(file, { crop: c, box: [pw, ph] });
      if (p.srcW < pw * 0.9) warns.push(`${src}: mala slika (${p.srcW} px sirine za panel ${pw} px)`);
      return `data:image/jpeg;base64,${readFileSync(p.file).toString('base64')}`;
    };
    const A = prep(fx.before, fx.cropBefore), B = prep(fx.after, fx.cropAfter);
    const totalW = slide ? pw : 2 * pw + gap;
    const cy = typeof fx.pos === 'number' ? fx.pos : 800;
    const x0 = 540 - totalW / 2, y0 = cy - ph / 2;
    const tA = 0, tB = fx._afterT ?? fx.afterDelay;
    const [la, lb] = (fx.labels || ['Pre', 'Posle']).map((l) => String(l).toUpperCase());
    const pill = (txt, x, y, a = 1) => {
      const size = 30, w = textWidth(txt, size, { kind: 'body', weight: 500, letterSpacing: 0.08 }) + 36, h = 56;
      return `<g opacity="${a}"><rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${h}" rx="${h / 2}" fill="${C.navy}" opacity="0.85"/>${textEl(txt, { x: x + w / 2 + 1.2, y: y + h / 2 + capHeight('body', size) / 2, size, kind: 'body', fill: C['gold-light'], letterSpacing: 0.08 })}</g>`;
    };
    const id = 'ba' + Math.round(pw + ph + x0);
    return {
      posY: cy,
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'pre/posle', x: x0, y: y0, w: totalW, h: ph }],
      texts: [{ role: 'label', text: la }, { role: 'label', text: lb }],
      frame(t, dur) {
        let out = `<defs><clipPath id="${id}a"><rect x="${r2(x0)}" y="${r2(y0)}" width="${pw}" height="${ph}" rx="32"/></clipPath><clipPath id="${id}b"><rect x="${r2(slide ? x0 : x0 + pw + gap)}" y="${r2(y0)}" width="${pw}" height="${ph}" rx="32"/></clipPath></defs>`;
        if (!slide) {
          const pa = phase(t, dur, { delay: tA }), pb = phase(t, dur, { delay: tB });
          const sa = fxIn(t, dur, { delay: tA, inDur: 0.55, from: 1.06, rise: 0, blur: 14 }), sb = fxIn(t, dur, { delay: tB, inDur: 0.55, from: 1.06, rise: 0, blur: 14 });
          out += wrapIn(`<image href="${A}" x="${r2(x0)}" y="${r2(y0)}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}a)"/>${pill(la, x0 + 20, y0 + 20)}`, sa, { cx: x0 + pw / 2, cy: y0 + ph / 2, id: id + 'A' });
          void pa;
          out += wrapIn(`<image href="${B}" x="${r2(x0 + pw + gap)}" y="${r2(y0)}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}b)"/>${pill(lb, x0 + pw + gap + 20, y0 + 20)}`, sb, { cx: x0 + pw + gap + pw / 2, cy: y0 + ph / 2, id: id + 'B' });
          void pb;
          return out;
        }
        const p = phase(t, dur);
        const k = easeInOut(clamp01((t - tB) / 0.9));
        const wx = r2(x0 + pw * k);
        out += `<g opacity="${p.a}" transform="translate(0 ${rise(p, 28)})">`;
        out += `<image href="${A}" x="${r2(x0)}" y="${r2(y0)}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}a)"/>`;
        if (k > 0) {
          out += `<defs><clipPath id="${id}w"><rect x="${r2(x0)}" y="${r2(y0)}" width="${r2(pw * k)}" height="${ph}"/></clipPath></defs>`;
          out += `<g clip-path="url(#${id}w)"><image href="${B}" x="${r2(x0)}" y="${r2(y0)}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}b)"/></g>`;
          if (k < 1) out += `<rect x="${r2(wx - 3)}" y="${r2(y0)}" width="6" height="${ph}" fill="${C.gold}"/>`;
        }
        out += pill(k < 0.5 ? la : lb, x0 + 20, y0 + 20);
        return out + '</g>';
      },
    };
  },
};
