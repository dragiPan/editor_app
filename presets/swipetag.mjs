// CTA oznaka: zlatna traka „prebrise“ s leva na desno i otkrije rec (navy Playfair 800), npr. „RUTINA“ pod navodnicima
// (da gledalac zna tacno sta da ukuca u DM ili komentar). Izlaz: traka se povuce udesno. Iznad glave, u sigurnoj zoni IG/TikTok.
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeInOut } from '../lib/motion.mjs';

export default {
  name: 'swipetag',
  kind: 'overlay',
  doc: 'CTA oznaka: zlatna traka prebrise s leva na desno i otkrije rec (navy Playfair 800), npr. „RUTINA“; izlaz udesno. Iznad glave.',
  params: { text: 'npr. „RUTINA“ pod navodnicima (obavezno)', sub: 'drugi red ispod, npr. „u DM ili u komentar“ (navy traka, Inter 500 krem)', y: 'centar y gornje trake (podrazumevano 360)', size: 'velicina slova (podrazumevano 104)', subSize: 'velicina slova drugog reda (podrazumevano 44)', dur: 's' },
  defaults: { y: 360, size: 104, subSize: 44, dur: 3, pos: 'fixed' },
  build(fx) {
    const txt = String(fx.text);
    const size = Number(fx.size);
    const tw = textWidth(txt, size, { kind: 'display' });
    const padX = 64, h = Math.round(size * 1.5);
    const w = tw + 2 * padX;
    const sk = 34;                                    // skos ivica (px)
    const x0 = 540 - (w + sk) / 2, y0 = fx.y - h / 2; // traka sa skosom (x0 .. x0 + w + sk) centrirana na 540
    const cap = capHeight('display', size);
    const id = 'swt' + Math.round(fx.y);
    // drugi red (opciono): manja navy traka ispod zlatne, isti skos, krem Inter 500
    const sub = fx.sub ? String(fx.sub) : '';
    const ss = Number(fx.subSize), sh = Math.round(ss * 1.7), sw = sub ? textWidth(sub, ss, { kind: 'body', weight: 500 }) + 2 * 34 : 0;
    const sx0 = 540 - (sw + sk) / 2, sy0 = y0 + h + 12;
    const boxes = [{ label: 'oznaka', text: true, x: x0 - 30, y: y0 - 10, w: w + sk + 60, h: h + 20 }];
    if (sub) boxes.push({ label: 'oznaka', text: true, x: sx0 - 20, y: sy0 - 6, w: sw + sk + 40, h: sh + 12 });
    const band = (bx, by, bw, bh, a, b) => `M${r2(bx + a)} ${r2(by + bh)}L${r2(bx + a + sk)} ${r2(by)}L${r2(bx + b + sk)} ${r2(by)}L${r2(bx + b)} ${r2(by + bh)}Z`;
    return {
      posY: fx.y,
      boxes,
      texts: [{ role: 'label', text: txt }, ...(sub ? [{ role: 'sub', text: sub }] : [])],
      frame(t, dur) {
        // ulaz: vodeca svetla traka (skos) prolazi, iza nje zlatna podloga; tekst klizne malo udesno
        const ki = easeOutSmooth(clamp01(t / 0.42));
        const ko = easeInOut(clamp01((t - (dur - 0.34)) / 0.34));
        if (ki <= 0) return '';
        const L = x0 + ko * (w + sk), R = x0 + ki * (w + sk);
        if (R - L < 1) return '';
        const poly = (a, b) => `M${r2(a)} ${r2(y0 + h)}L${r2(a + sk)} ${r2(y0)}L${r2(b)} ${r2(y0)}L${r2(b - sk)} ${r2(y0 + h)}Z`;
        let o = `<defs><clipPath id="${id}c"><path d="${poly(L, R)}"/></clipPath></defs>`;
        o += `<path d="${poly(L + 8, R + 8)}" transform="translate(0 10)" fill="#000" opacity="0.22"/>`;
        o += `<path d="${poly(L, R)}" fill="${C.gold}"/>`;
        const tx = 540 - (1 - ki) * 40 + ko * 40;
        o += `<g clip-path="url(#${id}c)">${textEl(txt, { x: tx, y: fx.y + cap / 2, size, kind: 'display', fill: C.navy })}</g>`;
        // svetla ivica koja vodi brisanje
        const lead = ki < 1 ? R : ko > 0 ? L + sk : null;
        const la = ki < 1 ? 1 - ki : ko < 1 ? ko * (1 - ko) * 4 : 0;
        if (lead != null && la > 0.02) o += `<path d="M${r2(lead - 26)} ${r2(y0 + h + 10)}L${r2(lead + sk - 26)} ${r2(y0 - 10)}L${r2(lead + sk - 8)} ${r2(y0 - 10)}L${r2(lead - 8)} ${r2(y0 + h + 10)}Z" fill="${C.cream}" opacity="${r2(0.9 * la)}"/>`;
        if (sub) {
          // drugi red: isto brisanje, malo kasnije; izlazi zajedno sa gornjim
          const si = easeOutSmooth(clamp01((t - 0.12) / 0.42));
          const a = ko * sw, b = si * sw;
          if (b - a > 1) {
            const sp = band(sx0, sy0, sw, sh, a, b);
            o += `<defs><clipPath id="${id}s"><path d="${sp}"/></clipPath></defs>`;
            o += `<path d="${band(sx0 + 6, sy0 + 8, sw, sh, a, b)}" fill="#000" opacity="0.18"/>`;
            o += `<path d="${sp}" fill="${C.navy}" opacity="0.92"/>`;
            const stx = 540 - (1 - si) * 30 + ko * 30;
            o += `<g clip-path="url(#${id}s)">${textEl(sub, { x: stx, y: sy0 + sh / 2 + capHeight('body', ss) / 2, size: ss, kind: 'body', weight: 500, fill: C.cream })}</g>`;
          }
        }
        return o;
      },
    };
  },
};
