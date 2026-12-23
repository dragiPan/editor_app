// Linije brzine (anime) sa ivica kadra ka centru: trepere svaki frejm, ne ulaze u elipsu oko lica/tela ni u zonu titlova.
// Za energiju u brzim uvodima (parodija). Preko je izvoza sa titlovima (titlovi ostaju), jer linije zaobilaze zonu titlova.
import { C } from '../lib/brand.mjs';
import { r2, clamp01 } from '../lib/motion.mjs';
import { beatPulse, gridOf } from '../lib/fxkit.mjs';

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export default {
  name: 'speedlines',
  kind: 'overlay',
  doc: 'Linije brzine sa ivica ka centru (trepere), zaobilaze elipsu oko lica/tela i zonu titlova. beats = jaci talas (vise i duze linije).',
  params: {
    cx: 'centar x (podrazumevano 540)', cy: 'centar y (podrazumevano 820)', rx: 'poluosa slobodne elipse x (podrazumevano 420)', ry: 'poluosa y (podrazumevano 640)',
    n: 'broj linija (podrazumevano 46)', opacity: '0-1 (podrazumevano 0,55)', beats: 'udari (linije se pojacaju ~0,3 s)', bpm: 'tempo muzike (linije pulsiraju u ritmu)', beat0: 's prvog udarca u klipu', dur: 's',
  },
  defaults: { cx: 540, cy: 820, rx: 420, ry: 640, n: 46, opacity: 0.55, dur: 1, clean: false, pos: 'fixed' },
  build(fx, ctx) {
    const z0 = (ctx.zone?.y0 ?? 1450) - 14, z1 = (ctx.zone?.y1 ?? 1622) + 14;
    const id = 'spl' + Math.round(fx.cx + fx.cy);
    const R = 1400;
    return {
      boxes: [{ label: 'linije', dim: true, x: 0, y: 0, w: 1080, h: 1920 }],
      texts: [],
      frame(t, dur) {
        const fade = clamp01(t / 0.12) * (1 - clamp01((t - (dur - 0.18)) / 0.18));
        if (fade <= 0) return '';
        let boost = 0;
        for (const b of fx._beats || []) { const tt = t - b; if (tt >= 0 && tt < 0.35) boost = Math.max(boost, 1 - tt / 0.35); }
        boost = Math.max(boost, 0.7 * beatPulse((ctx.start || 0) + t, gridOf(fx), 0.12));
        const fr = Math.floor(t * 30 + 1e-6);              // isto za sve podfrejmove jednog frejma
        const rnd = rng(fr * 7919 + 13);
        const n = Math.round(fx.n * (1 + 0.6 * boost));
        let d = '';
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          // ivica elipse u pravcu a
          const re = 1 / Math.sqrt((ca / fx.rx) ** 2 + (sa / fx.ry) ** 2);
          const r0 = re * (1.02 + rnd() * 0.25 * (1 - boost));
          const wdt = (0.004 + rnd() * 0.01) * (1 + boost);
          const x0 = fx.cx + ca * r0, y0 = fx.cy + sa * r0;
          const x1 = fx.cx + Math.cos(a - wdt) * R, y1 = fx.cy + Math.sin(a - wdt) * R;
          const x2 = fx.cx + Math.cos(a + wdt) * R, y2 = fx.cy + Math.sin(a + wdt) * R;
          d += `M${r2(x0)} ${r2(y0)}L${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}Z`;
        }
        const op = r2(fx.opacity * fade * (0.8 + 0.4 * boost));
        return `<defs><clipPath id="${id}c"><rect x="0" y="0" width="1080" height="${z0}"/><rect x="0" y="${z1}" width="1080" height="${1920 - z1}"/></clipPath></defs><g clip-path="url(#${id}c)" opacity="${op}"><path d="${d}" fill="${C.white}"/></g>`;
      },
    };
  },
};
