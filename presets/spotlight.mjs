// Spotlight: zatamni kadar navy slojem 70% osim pravougaonika ili kruga oko onoga sto se pokazuje.
import { C } from '../lib/brand.mjs';
import { phase, textEl, textWidth, capHeight, r2 } from '../lib/motion.mjs';

export default {
  name: 'spotlight',
  kind: 'overlay',
  doc: 'Zatamni sve osim izabranog dela kadra (box ili circle), sa opcionom oznakom.',
  params: { box: '[x, y, w, h] u px platna 1080 × 1920', circle: '[cx, cy, r] umesto box', label: 'oznaka iznad otvora, do 3 reci (opciono)', dur: 's' },
  defaults: { dur: 2.5 },
  build(fx) {
    let hole, outline, bb;
    if (fx.circle) {
      const [cx, cy, r] = fx.circle;
      hole = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
      outline = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.gold}" stroke-width="4"/>`;
      bb = { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r };
    } else {
      const [x, y, w, h] = fx.box || [240, 600, 600, 600];
      const rr = 32;
      hole = `M${x + rr} ${y}h${w - 2 * rr}a${rr} ${rr} 0 0 1 ${rr} ${rr}v${h - 2 * rr}a${rr} ${rr} 0 0 1 ${-rr} ${rr}h${-(w - 2 * rr)}a${rr} ${rr} 0 0 1 ${-rr} ${-rr}v${-(h - 2 * rr)}a${rr} ${rr} 0 0 1 ${rr} ${-rr}Z`;
      outline = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="none" stroke="${C.gold}" stroke-width="4"/>`;
      bb = { x, y, w, h };
    }
    const lab = fx.label ? String(fx.label).toUpperCase() : null;
    const lw = lab ? textWidth(lab, 38, { kind: 'body', weight: 500, letterSpacing: 0.08 }) + 80 : 0;
    const ly = bb.y - 40 - 84;
    return {
      boxes: [{ label: 'spotlight', x: 0, y: 0, w: 1080, h: 1920, dim: true }, ...(lab ? [{ label: 'oznaka', text: true, x: 540 - lw / 2, y: ly, w: lw, h: 84 }] : [])],
      texts: lab ? [{ role: 'label', text: fx.label }] : [],
      frame(t, dur) {
        const p = phase(t, dur, { inDur: 0.45, outDur: 0.3 });
        let s = `<g opacity="${p.a}"><path d="M0 0H1080V1920H0Z ${hole}" fill="${C.navy}" fill-rule="evenodd" opacity="0.7"/>`;
        if (lab) s += `<rect x="${r2(540 - lw / 2)}" y="${ly}" width="${r2(lw)}" height="84" rx="42" fill="${C.navy}"/>` + textEl(lab, { x: 540 + 1.5, y: ly + 42 + capHeight('body', 38) / 2, size: 38, kind: 'body', fill: C['gold-light'], letterSpacing: 0.08 });
        return s + '</g>';
      },
    };
  },
};
