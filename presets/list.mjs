// Lista: stavke se pojavljuju jedna po jedna, svaka na svoju rec iz govora; zlatna kvacica (Lucide check).
// columns: 2 = kompaktna mreza (staje iznad glave u talking-head kadru).
import { readFileSync } from 'node:fs';
import { C, rel } from '../lib/brand.mjs';
import { iconInner } from '../lib/icons.mjs';
import { fxIn, wrapIn, phase, rise, textEl, fitText, capHeight, r2, easeOut, clamp01 } from '../lib/motion.mjs';

const CHECK = readFileSync(rel('brand/icons/lucide/check.svg'), 'utf8').match(/<path[^>]*\/>|<polyline[^>]*\/>/g).join('');

export default {
  name: 'list',
  kind: 'overlay',
  doc: 'Lista stavki na navy kartici; svaka stavka ulazi na svoj citat (items[].at). Zlatna kvacica ispred. columns: 2 za kompaktnu mrezu.',
  params: {
    items: '[{ text, at }] — at kao i svako sidro (quote/cue/t) (obavezno)',
    title: 'naslov liste, Inter 500 (opciono)',
    icon: 'check (zlatna kvacica, podrazumevano) | empty (prazan kruzic: „nema“) ',
    columns: '1 | 2 (podrazumevano: 2 ako su sve stavke kratke i ima ih 4+, inace 1)',
    pos: 'auto | top | center | broj (y vrha kartice)',
    dur: 's (ili until)',
  },
  defaults: { pos: 'auto', dur: 4, scale: 1 },
  shrink: (fx) => (fx.scale > 0.8 ? { ...fx, scale: +(fx.scale - 0.06).toFixed(2) } : null),
  build(fx, ctx) {
    const s0 = fx.scale || 1;
    const items = fx.items.map((it, i) => ({ ...it, tLocal: fx._itemTimes?.[i] ?? i * 0.6 }));
    const cols = fx.columns || (items.length >= 4 && items.every((it) => it.text.length <= 16) ? 2 : 1);
    const size = Math.round(50 * s0), iconS = Math.round(52 * s0), gapX = Math.round(20 * s0), rowGap = Math.round(24 * s0), padX = Math.round(48 * s0), padY = Math.round(40 * s0), colGap = 28;
    const w = 816, x = 132;
    const colW = (w - 2 * padX - (cols - 1) * colGap) / cols;
    const textMaxW = colW - iconS - gapX;
    const rows = items.map((it) => fitText(it.text, { kind: 'body', weight: 500, maxW: textMaxW, maxSize: size, minSize: Math.round(40 * s0), maxLines: 2, lineH: 1.25 }));
    const cap = capHeight('body', size);
    const tSize = Math.round(38 * s0);
    const titleH = fx.title ? capHeight('body', tSize) + Math.round(28 * s0) : 0;
    const itemH = rows.map((r) => Math.max(iconS, cap + (r.lines.length - 1) * r.lineH + 12));
    const nRows = Math.ceil(items.length / cols);
    const rowH = Array.from({ length: nRows }, (_, r) => Math.max(...itemH.slice(r * cols, r * cols + cols)));
    const h = 2 * padY + titleH + rowH.reduce((a, b) => a + b, 0) + rowGap * (nRows - 1);
    const y = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'center' ? 820 - h / 2 : 360;
    const rowY = rowH.map((_, r) => y + padY + titleH + rowH.slice(0, r).reduce((a, b) => a + b, 0) + r * rowGap);
    return {
      posY: y,
      boxes: [{ label: 'lista', text: true, x, y, w, h }],
      texts: [...(fx.title ? [{ role: 'label', text: fx.title }] : []), ...items.map((it) => ({ role: 'item', text: it.text }))],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.5, from: 0.94, rise: 18, blur: 10 });
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${r2(h)}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        if (fx.title) s += textEl(fx.title.toUpperCase(), { x: x + padX, y: y + padY + capHeight('body', tSize), size: tSize, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08 });
        items.forEach((it, i) => {
          const k = easeOut(clamp01((t - it.tLocal) / 0.35));
          if (k <= 0) return;
          const r = Math.floor(i / cols), c = i % cols;
          const ix = x + padX + c * (colW + colGap), cy = rowY[r];
          const iy = cy + (rowH[r] - iconS) / 2 - 4;
          s += `<g opacity="${r2(k)}" transform="translate(${r2((1 - k) * -28)} 0)">`;
          const ic = fx.icon === 'empty' ? iconInner('circle') : CHECK;
          s += `<g transform="translate(${r2(ix)} ${r2(iy)}) scale(${r2(iconS / 24)})" fill="none" stroke="${fx.icon === 'empty' ? C['gold-light'] : C.gold}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${fx.icon === 'empty' ? ' opacity="0.8"' : ''}>${ic}</g>`;
          rows[i].lines.forEach((l, j) => { s += textEl(l.text, { x: ix + iconS + gapX, y: cy + (rowH[r] - (cap + (rows[i].lines.length - 1) * rows[i].lineH)) / 2 + cap + j * rows[i].lineH, size: rows[i].size, kind: 'body', fill: C.cream, anchor: 'start' }); });
          s += '</g>';
        });
        return wrapIn(s, st, { cx: 540, cy: y + h / 2, id: 'ls' + Math.round(y) });
      },
    };
  },
};
