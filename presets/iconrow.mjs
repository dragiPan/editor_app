// Red ikonica: pojave se jedna po jedna (zlatne), pa izblede jedna po jedna dok broj pada (npr. Zdrave navike 4 -> 0).
// Za „nisam imao nista od ovoga“ ili obrnuto (fade: false = ostaju upaljene, broj raste).
import { C } from '../lib/brand.mjs';
import { iconAt } from '../lib/icons.mjs';
import { textEl, capHeight, r2, fxIn, wrapIn, easeOutSmooth, clamp01, textWidth } from '../lib/motion.mjs';

export default {
  name: 'iconrow',
  kind: 'overlay',
  doc: 'Red ikonica sa oznakama i brojem: ikonice se pojave jedna po jedna, pa izblede (fade) dok broj pada do 0; ili ostanu i broj raste.',
  params: {
    title: 'oznaka gore levo, npr. „Zdrave navike“ (obavezno)', items: '[{ icon, label }] (lucide ikonice) (obavezno)',
    fade: 'true (podrazumevano) = ikonice izblede i broj pada do 0; false = broj raste do broja ikonica',
    fadeAt: 's od pocetka kad krece bledenje (podrazumevano posle pojave svih)', pos: 'auto | broj (y centra)', dur: 's',
  },
  defaults: { fade: true, pos: 'auto', dur: 2.5, scale: 1 },
  shrink: (fx) => (fx.scale > 0.8 ? { ...fx, scale: +(fx.scale - 0.06).toFixed(2) } : null),
  build(fx) {
    const k = fx.scale || 1, n = fx.items.length;
    const pad = Math.round(40 * k), tSize = Math.round(36 * k), numSize = Math.round(84 * k), iconS = Math.round(92 * k), lSize = Math.round(30 * k);
    const tCap = capHeight('body', tSize), nCap = capHeight('display', numSize);
    const headH = Math.max(tCap, nCap);
    const rowH = iconS + Math.round(18 * k) + capHeight('body', lSize);
    const h = Math.round(2 * pad + headH + Math.round(26 * k) + rowH);
    const cy = typeof fx.pos === 'number' ? fx.pos : 820;
    const x = 132, w = 816, y = cy - h / 2;
    const cellW = (w - 2 * pad) / n;
    const rowY = y + pad + headH + Math.round(26 * k);
    const appear = fx.items.map((_, i) => 0.25 + i * 0.16);
    const fadeAt = fx.fadeAt ?? appear[n - 1] + 0.55;
    const dimT = fx.items.map((_, i) => fadeAt + i * 0.22);
    const id = 'ir' + Math.round(cy);
    return {
      posY: cy,
      boxes: [{ label: 'ikonice', text: true, x, y, w, h }],
      texts: [{ role: 'label', text: fx.title }, ...fx.items.map((i) => ({ role: 'body', text: i.label || '' }))],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.45, from: 0.94, rise: 18, blur: 10 });
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${h}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        s += textEl(String(fx.title).toUpperCase(), { x: x + pad, y: y + pad + headH / 2 + tCap / 2, size: tSize, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08 });
        let lit = 0;
        fx.items.forEach((it, i) => {
          const ka = easeOutSmooth((t - appear[i]) / 0.45);
          if (ka <= 0) return;
          const kd = fx.fade ? clamp01((t - dimT[i]) / 0.35) : 0;
          if (ka > 0.5 && kd < 0.5) lit++;
          const cx = x + pad + cellW * (i + 0.5);
          const sc = r2(0.7 + 0.3 * ka);
          const op = r2(Math.min(1, ka * 1.5) * (1 - 0.68 * kd));
          const col = kd > 0.5 ? C.cream : C.gold;
          s += `<g opacity="${op}" transform="translate(${r2(cx)} ${r2(rowY + iconS / 2)}) scale(${sc}) translate(${r2(-cx)} ${r2(-(rowY + iconS / 2))})">${iconAt(it.icon, { x: cx - iconS / 2, y: rowY, size: iconS, color: col })}`;
          if (it.label) s += textEl(it.label, { x: cx, y: rowY + iconS + Math.round(18 * k) + capHeight('body', lSize), size: lSize, kind: 'body', fill: C.cream });
          s += '</g>';
        });
        const shown = fx.fade ? (t < fadeAt ? lit : lit) : lit;
        s += textEl(String(shown), { x: x + w - pad, y: y + pad + headH / 2 + nCap / 2, size: numSize, anchor: 'end' });
        void textWidth;
        return wrapIn(s, st, { cx: 540, cy, id });
      },
    };
  },
};
