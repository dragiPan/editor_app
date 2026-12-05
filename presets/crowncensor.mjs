// Cenzura usta: mala navy kruna (kanonska) na krem krugu preko usta dok se izgovara psovka; prati lice iz analize
// (UltraFace, 4 uzorka/s, interpolirano). Zvuk ide posebno: sfx gen "beep" + "mute" (utisan govor).
import { C, crownCentered } from '../lib/brand.mjs';
import { r2, clamp01, easeIn, easeOutBack } from '../lib/motion.mjs';

export default {
  name: 'crowncensor',
  kind: 'overlay',
  doc: 'Navy kruna na krem krugu preko usta (prati lice iz analize), za cenzurisanu rec. Uz to: sfx gen beep sa mute.',
  params: { r: 'poluprecnik kruga u px (podrazumevano 0,3 sirine lica)', mouth: 'polozaj usta u licu 0-1 od vrha (podrazumevano 0,8)', dur: 's', allowFace: 'uvek true (namerno preko lica)' },
  defaults: { mouth: 0.8, dur: 0.8, pos: 'center', allowFace: true, clean: false },
  build(fx, ctx) {
    const faces = (ctx.analysis?.faces || []).filter((f) => f.face && f.t >= (ctx.start ?? 0) - 1 && f.t <= (ctx.end ?? 1e9) + 1);
    const fallback = ctx.face || { x: 390, y: 590, w: 280, h: 416 };
    const at = (T) => {
      if (!faces.length) return fallback;
      let a = faces[0], b = faces[faces.length - 1];
      for (let i = 0; i < faces.length - 1; i++) if (faces[i].t <= T && faces[i + 1].t >= T) { a = faces[i]; b = faces[i + 1]; break; }
      const k = b.t > a.t ? clamp01((T - a.t) / (b.t - a.t)) : 0;
      const L = (p) => a.face[p] + (b.face[p] - a.face[p]) * k;
      return { x: L('x'), y: L('y'), w: L('w'), h: L('h') };
    };
    const f0 = at((ctx.start ?? 0) + 0.2);
    const R = Number(fx.r) || f0.w * 0.3;
    return {
      posY: f0.y + f0.h * fx.mouth,
      boxes: [{ label: 'kruna', x: f0.x + f0.w / 2 - R, y: f0.y + f0.h * fx.mouth - R, w: 2 * R, h: 2 * R }],
      texts: [],
      frame(t, dur) {
        const f = at((ctx.start ?? 0) + t);
        const cx = f.x + f.w / 2, cy = f.y + f.h * fx.mouth;
        const k = easeOutBack(clamp01(t / 0.16), 2.0), ko = easeIn(clamp01((t - (dur - 0.14)) / 0.14));
        const s = k * (1 - ko);
        if (s <= 0.01) return '';
        const wob = Math.sin(t * 22) * 4 * (1 - clamp01(t / 0.5));
        return `<g transform="translate(${r2(cx)} ${r2(cy)}) rotate(${r2(wob)}) scale(${r2(s)}) translate(${r2(-cx)} ${r2(-cy)})">`
          + `<circle cx="${r2(cx)}" cy="${r2(cy + 4)}" r="${r2(R)}" fill="#000" opacity="0.25"/>`
          + `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R)}" fill="${C.cream}"/>`
          + crownCentered({ cx, cy: cy + R * 0.04, w: R * 1.3, fill: C.navy }) + '</g>';
      },
    };
  },
};
