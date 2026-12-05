// Fotografija preko celog kadra 9:16 (cutaway): popuni kadar sa glavom u kadru, blag ravnomeran zum, meko pretapanje.
// Pokriva ceo kadar, pa se ispod automatski koristi cist snimak (bez titlova) ako ga klip ima.
import { readFileSync } from 'node:fs';
import { resolveCrop } from './card.mjs';
import { r2, easeOut, easeIn, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'photo',
  kind: 'overlay',
  doc: 'Fotografija preko celog ekrana 9:16 (cutaway), glava u kadru, blag zum (Ken Burns), meko pretapanje. Ispod ide cist snimak bez titlova.',
  params: {
    src: 'slika (npr. assets/i-tako-je-nastao-routine-king.jpg) (obavezno)',
    crop: '"9:16" (podrazumevano, iz analize slike: glava u kadru) ili [x, y, w, h]',
    zoom: 'krajnji zum 1,00-1,08 (podrazumevano 1,04; 1 = bez zuma)',
    dim: 'navy zatamnjenje 0-0,5 da tekst preko slike bude citljiv (podrazumevano 0)',
    dur: 's',
  },
  defaults: { crop: '9:16', zoom: 1.04, dim: 0, dur: 3, pos: 'center' },
  build(fx, ctx) {
    const warns = [];
    const file = ctx.resolveSrc(fx.src);
    const crop = resolveCrop(file, fx.crop, ctx, warns);
    const prep = ctx.prepareImage(file, { crop, box: [1080 * 1.1, 1920 * 1.1] });
    if (prep.srcW < 900) warns.push(`slika je mala za ceo ekran (${prep.srcW}×${prep.srcH})`);
    const uri = `data:image/jpeg;base64,${readFileSync(prep.file).toString('base64')}`;
    const z = Math.max(1, Math.min(1.08, Number(fx.zoom) || 1));
    // pokrij ceo kadar (cover)
    const k = Math.max(1080 / prep.srcW, 1920 / prep.srcH);
    const w = prep.srcW * k, h = prep.srcH * k;
    const x = (1080 - w) / 2, y = (1920 - h) / 2;
    return {
      posY: 960,
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'pozadina', x: 0, y: 0, w: 1080, h: 1920 }],
      texts: [],
      frame(t, dur) {
        const a = r2(easeOut(clamp01(t / 0.35)) * (1 - easeIn(clamp01((t - (dur - 0.3)) / 0.3))));
        const s = r2((1 + (z - 1) * clamp01(t / dur)) * 1000) / 1000;
        let out = `<g opacity="${a}"><g transform="translate(540 960) scale(${s}) translate(-540 -960)"><image href="${uri}" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" preserveAspectRatio="none"/></g>`;
        if (fx.dim) out += `<rect width="1080" height="1920" fill="#13213B" opacity="${Math.min(0.5, fx.dim)}"/>`;
        return out + '</g>';
      },
    };
  },
};
