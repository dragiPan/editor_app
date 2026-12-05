// Istaknut broj koji odbrojava do vrednosti (Playfair 800, decimalni zarez, cifre fiksne sirine).
import { C } from '../lib/brand.mjs';
import { fxIn, wrapIn, phase, rise, textEl, textWidth, capHeight, fmtSr, r2, easeOut, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'number',
  kind: 'overlay',
  doc: 'Broj koji odbrojava do vrednosti (npr. 84,6 kg) na navy kartici, opciono oznaka iznad.',
  params: { to: 'krajnja vrednost (obavezno)', from: 'pocetna (podrazumevano oko 80% od to)', decimals: 'broj decimala', unit: 'jedinica (kg, %, koraka)', label: 'oznaka iznad, do 3 reci', pos: 'auto | center | top | broj (y centra)', dur: 's' },
  defaults: { decimals: 0, unit: '', pos: 'auto', dur: 2.5, scale: 1 },
  shrink: (fx) => (fx.scale > 0.7 ? { ...fx, scale: +(fx.scale - 0.06).toFixed(2) } : null),
  build(fx, ctx) {
    const to = Number(fx.to), dec = Number(fx.decimals || 0);
    const from = fx.from != null ? Number(fx.from) : Math.round(to * 0.8 * 10 ** dec) / 10 ** dec;
    const sk = fx.scale || 1;
    const size = Math.round(168 * sk), unitSize = Math.round(60 * sk), labelSize = Math.max(34, Math.round(38 * sk));
    const finalStr = fmtSr(to, dec);
    const digitW = textWidth('0', size, { kind: 'display' });   // slot iste sirine (tabularno), broj ne drhti
    const charW = (ch) => (/\d/.test(ch) ? digitW : textWidth(ch, size, { kind: 'display' }));
    const numW = [...finalStr].reduce((s, ch) => s + charW(ch), 0);
    const unitW = fx.unit ? textWidth(' ' + fx.unit, unitSize, { kind: 'body', weight: 500 }) + 12 : 0;
    const totalW = numW + unitW;
    const cap = capHeight('display', size);
    const lcap = capHeight('body', labelSize);
    const labelBlock = fx.label ? lcap + Math.round(36 * sk) : 0;
    const padX = Math.round(64 * sk), padY = Math.round(52 * sk);
    const w = Math.max(totalW, fx.label ? textWidth(String(fx.label).toUpperCase(), labelSize, { kind: 'body', weight: 500, letterSpacing: 0.08 }) : 0) + 2 * padX;
    const h = labelBlock + cap + 2 * padY + size * 0.08;
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'top' ? 520 : 820;
    const x = 540 - w / 2, y = cy - h / 2;
    const base = y + padY + labelBlock + cap;
    const left = 540 - totalW / 2;
    return {
      posY: cy,
      boxes: [{ label: 'broj', text: true, x, y, w, h }],
      texts: fx.label ? [{ role: 'label', text: fx.label }] : [],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.5, from: 0.88, rise: 20, blur: 12 });
        const countDur = Math.min(1.4, dur * 0.6);
        const k = easeOut(clamp01((t - 0.1) / countDur));
        const val = from + (to - from) * k;
        let str = fmtSr(Math.round(val * 10 ** dec) / 10 ** dec, dec);
        // poravnanje udesno u sirini konacnog broja (cifre fiksne sirine, broj ne "drhti")
        const sw = [...str].reduce((s, ch) => s + charW(ch), 0);
        let cx = left + (numW - sw);
        let s = '';
        s += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        if (fx.label) s += textEl(String(fx.label).toUpperCase(), { x: 540, y: y + padY + lcap, size: labelSize, kind: 'body', fill: C['gold-light'], letterSpacing: 0.08 });
        for (const ch of str) { const cw = charW(ch); s += textEl(ch, { x: cx + cw / 2, y: base, size }); cx += cw; }
        if (fx.unit) s += textEl(fx.unit, { x: left + numW + 22, y: base, size: unitSize, kind: 'body', fill: C['gold-light'], anchor: 'start' });
        return wrapIn(s, st, { cx: 540, cy, id: 'nm' + Math.round(cy) });
      },
    };
  },
};
