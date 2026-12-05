// Stepenice: blokovi rastu jedan po jedan (svaki na svoju rec), kao sitnice koje se slazu jedna na drugu;
// na kraju kanonska kruna sleti uspravno na najvisu stepenicu (glavni fajl 2.6: iznad predmeta, uspravna, sa razmakom).
import { C, crownCentered } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, fxIn, wrapIn, easeOutSmooth, clamp01 } from '../lib/motion.mjs';

export default {
  name: 'steps',
  kind: 'overlay',
  doc: 'Stepenice koje rastu jedna po jedna (items [{ text, at }]) i kruna koja na kraju sleti na vrh (crownAt). Za „male korake koji se slazu“.',
  params: {
    items: '[{ text?, at? }] stepenice (tekst na stepenici, npr. „+1%“); bez at: ravnomerno (obavezno)',
    title: 'oznaka gore levo (opciono)', crownAt: 'sidro kad kruna sleti (podrazumevano posle poslednje stepenice)',
    pos: 'center | broj (y centra)', allowFace: 'true = preko lica (cutaway)', dur: 's (ili until)',
  },
  defaults: { pos: 'center', dur: 4, allowFace: true },
  build(fx) {
    const n = fx.items.length;
    const w = 816, h = 760, x = 132, pad = 48, gap = 18;
    const cy = typeof fx.pos === 'number' ? fx.pos : 820;
    const y = cy - h / 2;
    const tSize = 36, tCap = capHeight('body', tSize);
    const bw = (w - 2 * pad - (n - 1) * gap) / n;
    const base = y + h - pad;
    const crownW = Math.min(170, bw * 0.9), crownH = crownW * (91.09 / 91.41);
    const maxH = h - 2 * pad - (fx.title ? tCap + 40 : 0) - crownH - 40, minH = maxH * 0.22;
    const hs = Array.from({ length: n }, (_, i) => minH + ((maxH - minH) * i) / Math.max(1, n - 1));
    // ritam: interval (s) = ravnomerne stepenice; inace sidra stavki (at)
    const grow = fx.grow ?? 0.32;
    const times = fx.items.map((it, i) => (fx.interval ? (fx.first ?? 0.3) + i * fx.interval : fx._itemTimes?.[i] ?? 0.35 + i * 0.45));
    const crownT = fx._crownT ?? times[n - 1] + (fx.interval ? fx.interval * 0.6 : 0.55);
    const id = 'sp' + Math.round(cy);
    return {
      posY: cy,
      boxes: [{ label: 'stepenice', text: true, x, y, w, h }],
      texts: [...(fx.title ? [{ role: 'label', text: fx.title }] : []), ...fx.items.filter((i) => i.text).map((i) => ({ role: 'body', text: i.text }))],
      frame(t, dur) {
        const st = fxIn(t, dur, { inDur: 0.45, from: 0.95, rise: 20, blur: 10 });
        let s = `<rect x="${x}" y="${r2(y)}" width="${w}" height="${h}" rx="32" fill="${C.navy}" opacity="0.7"/>`;
        if (fx.title) s += textEl(String(fx.title).toUpperCase(), { x: x + pad, y: y + pad + tCap, size: tSize, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08 });
        fx.items.forEach((it, i) => {
          const k = easeOutSmooth((t - times[i]) / grow);
          if (k <= 0) return;
          const bh = hs[i] * k, bx = x + pad + i * (bw + gap);
          // poslednja stepenica postane zlatna kad kruna sleti (istaknut vrh)
          const hot = i === n - 1 ? clamp01((t - crownT - 0.15) / 0.3) : 0;
          s += `<rect x="${r2(bx)}" y="${r2(base - bh)}" width="${r2(bw)}" height="${r2(bh)}" rx="16" fill="${C.cream}" opacity="${r2(Math.min(1, k * 1.6))}"/>`;
          if (hot > 0) s += `<rect x="${r2(bx)}" y="${r2(base - bh)}" width="${r2(bw)}" height="${r2(bh)}" rx="16" fill="${C.gold}" opacity="${r2(hot)}"/>`;
          if (it.text && k > 0.5) {
            let size = 40; while (size > 26 && textWidth(it.text, size, { kind: 'body', weight: 500 }) > bw - 16) size -= 2;
            s += textEl(it.text, { x: bx + bw / 2, y: base - bh + 26 + capHeight('body', size), size, kind: 'body', fill: C.navy, opacity: r2(clamp01((k - 0.5) * 2)) });
          }
        });
        const kc = easeOutSmooth((t - crownT) / 0.45);
        if (kc > 0) {
          const tx = x + pad + (n - 1) * (bw + gap) + bw / 2, ty = base - hs[n - 1] - 16 - crownH / 2;
          // posle sletanja: blag ravnomeran puls (1 -> 1,14 -> 1), dozvoljeno za krunu (skala, bez sjaja)
          const pu = clamp01((t - crownT - 0.3) / 0.5), sc = r2(1 + 0.14 * Math.sin(pu * Math.PI));
          s += `<g opacity="${r2(Math.min(1, kc * 1.8))}" transform="translate(${r2(tx)} ${r2(ty + (1 - kc) * -80)}) scale(${sc}) translate(${r2(-tx)} ${r2(-ty)})">${crownCentered({ cx: tx, cy: ty, w: crownW, fill: C.gold })}</g>`;
        }
        return wrapIn(s, st, { cx: 540, cy, id });
      },
    };
  },
};
