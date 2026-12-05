// Niz fotografija koje padaju jedna preko druge (kao odstampane slike na stolu), svaka na svoju rec iz govora.
// Ranije slike ostaju ispod, blago nakrivljene; na kraju sve izlaze zajedno. Za montazu „kakav sam bio“.
import { photoFrame, loadPhoto } from './image.mjs';
import { r2, fxIn, wrapIn, easeOutSmooth, clamp01 } from '../lib/motion.mjs';

const TILTS = [-5, 4, -2.5, 3.5, -4];
const FROM = [[-260, 140], [260, 160], [-200, -140], [220, -120], [0, 220]];

export default {
  name: 'stack',
  kind: 'overlay',
  doc: 'Fotografije padaju jedna preko druge (svaka na svoj citat), blago nakrivljene; na kraju izlaze zajedno. Za brzu montazu iz proslosti.',
  params: {
    items: '[{ src, at, label?, tilt?, crop? }] — at kao svako sidro (obavezno)',
    x: 'centar x (podrazumevano 540)', y: 'centar y (podrazumevano 800)', w: 'sirina slike u px (podrazumevano 560)',
    crop: 'podrazumevano "4:5"', dur: 's (ili until)', allowFace: 'true = preko lica (podrazumevano za montazu)',
  },
  defaults: { x: 540, y: 800, w: 560, crop: '4:5', dur: 4, pos: 'fixed', allowFace: true },
  build(fx, ctx) {
    const warns = [];
    const photos = fx.items.map((it, i) => {
      const crop = it.crop || fx.crop;
      const ar0 = { '4:5': 1.25, '1:1': 1, '9:16': 16 / 9 }[crop] || 1.25;
      const ph = loadPhoto(fx, ctx, it.src, crop, fx.w, fx.w * ar0, warns);
      return { ...ph, h: Math.round(fx.w * ph.ar), tilt: it.tilt ?? TILTS[i % TILTS.length], from: FROM[i % FROM.length], t0: fx._itemTimes?.[i] ?? i * 0.8, label: it.label ? String(it.label).toUpperCase() : null };
    });
    const maxH = Math.max(...photos.map((p) => p.h));
    const id = 'st' + Math.round(fx.x + fx.y);
    return {
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'slike', x: fx.x - fx.w / 2 - 60, y: fx.y - maxH / 2 - 60, w: fx.w + 120, h: maxH + 120 }],
      texts: photos.filter((p) => p.label).map((p) => ({ role: 'label', text: p.label })),
      frame(t, dur) {
        const ex = fxIn(t, dur, { inDur: 0.001, from: 1, rise: 0, blur: 10, outDur: 0.32, outTo: 1.05 });
        let s = '';
        photos.forEach((p, i) => {
          const lt = t - p.t0;
          if (lt < 0) return;
          const k = easeOutSmooth(lt / 0.5);
          const a = r2(clamp01(lt / 0.16));
          const blur = r2((1 - k) * 14);
          const dx = r2((1 - k) * p.from[0]), dy = r2((1 - k) * p.from[1]);
          const rot = r2(p.tilt + (1 - k) * p.tilt * 2.2);
          const sc = r2((1.08 - 0.08 * k) * 1000) / 1000;
          // slike koje su ispod blago se povuku (dubina), bez senki
          const under = photos.slice(i + 1).filter((q) => t >= q.t0).length;
          const back = under ? r2(1 - 0.03 * Math.min(2, under)) : 1;
          const inner = photoFrame({ uri: p.uri, cx: fx.x, cy: fx.y, w: fx.w, h: p.h, id: `${id}${i}`, label: p.label });
          s += `<g transform="translate(${dx} ${dy})">${wrapIn(inner, { a, s: r2(sc * back * 1000) / 1000, dy: 0, blur }, { cx: fx.x, cy: fx.y, id: `${id}${i}`, tilt: rot })}</g>`;
        });
        return wrapIn(s, ex, { cx: fx.x, cy: fx.y, id: id + 'x' });
      },
    };
  },
};
