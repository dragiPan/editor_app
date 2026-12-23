// Blesak preko celog kadra na udarcima (2-4 frejma, beo, prozirno) ili zlatni „light leak“ koji prede preko kadra.
// Kratko je, pa ostaje izvoz sa titlovima (titlovi samo trepnu sa kadrom). Za brze uvode i udarce u muzici.
import { C } from '../lib/brand.mjs';
import { r2, clamp01, easeInOut } from '../lib/motion.mjs';

export default {
  name: 'flash',
  kind: 'overlay',
  doc: 'Blesak preko kadra na beats (beo, ~3 frejma) ili mode leak: zlatni meki sjaj koji prede preko kadra (s leva na desno) za dur.',
  params: { mode: 'flash | leak', beats: 'sidra bleska (flash)', opacity: '0-1 (podrazumevano 0,4 flash, 0,45 leak)', len: 's trajanja bleska (podrazumevano 0,12)', y: 'visina leak-a (podrazumevano 520)', dur: 's' },
  defaults: { mode: 'flash', len: 0.12, y: 520, dur: 0.6, clean: false, pos: 'fixed' },
  build(fx) {
    const id = 'fl' + Math.round(Number(fx.y));
    return {
      boxes: [{ label: 'blesak', dim: true, x: 0, y: 0, w: 1080, h: 1920 }],
      texts: [],
      frame(t, dur) {
        if (fx.mode === 'leak') {
          const k = easeInOut(clamp01(t / dur));
          const a = Math.sin(Math.PI * clamp01(t / dur)) * (fx.opacity ?? 0.45);
          if (a <= 0.01) return '';
          const cx = -400 + k * 1900;
          return `<defs><radialGradient id="${id}" cx="${r2(cx)}" cy="${fx.y}" r="620" gradientUnits="userSpaceOnUse" gradientTransform="translate(${r2(cx)} ${fx.y}) scale(1 0.55) translate(${r2(-cx)} ${-fx.y})"><stop offset="0" stop-color="${C['gold-light']}" stop-opacity="1"/><stop offset="0.45" stop-color="${C.gold}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#${id})" opacity="${r2(a)}"/>`;
        }
        let a = 0;
        for (const b of fx._beats?.length ? fx._beats : [0]) {
          const tt = t - b;
          if (tt >= 0 && tt < fx.len) a = Math.max(a, 1 - tt / fx.len);
        }
        if (a <= 0.01) return '';
        return `<rect width="1080" height="1920" fill="${C.white}" opacity="${r2(a * (fx.opacity ?? 0.4))}"/>`;
      },
    };
  },
};
