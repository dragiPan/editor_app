// Uvod sa isecenim predmetom (npr. saka koja pokazuje 5): kadar stane, zlatni obris se iscrta oko predmeta,
// pozadina se iz predmeta otvori u brend scenu (navy), predmet se pomeri ulevo, a desno od njega reci ulaze jedna po jedna
// (+ manji tekst u zagradi ispod). Izrez pravi: python lib/cutout.py (SAM) -> <src>.json, <src>-crop.png, <src>-frame.jpg.
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { wrap } from '../lib/render.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeInOut, easeOutSmooth, easeOutBack, blurFilter } from '../lib/motion.mjs';

export default {
  name: 'handcut',
  kind: 'overlay',
  doc: 'Zamrznut kadar, zlatni obris isecenog predmeta (saka), pozadina se otvori u navy scenu, predmet ide ulevo, desno reci jedna po jedna + tekst u zagradi.',
  params: {
    src: 'osnova izreza bez nastavka, npr. "izlaz/saka" (cita .json, -crop.png, -frame.jpg) (obavezno)',
    words: 'reci desno, jedna po redu, npr. ["TOP *5*", "NAVODNO", "ZDRAVIH", "HRANA"]; *x* = zlatno (obavezno)',
    sub: 'manji tekst ispod (npr. „(koje ti zapravo odmažu da smršaš)“)',
    beats: 'sidra: po jedno za svaku rec, pa pocetak i kraj teksta ispod (reci teksta se rasporede izmedju)',
    to: '{ x, y, s, rot }: centar, skala i nagib predmeta posle pomeranja (podrazumevano 268, 820, 0,72, -6)',
    textX: 'leva ivica teksta (podrazumevano 500)', textW: 'najveca sirina teksta (podrazumevano 420)', dur: 's',
  },
  defaults: { textX: 478, textW: 462, dur: 3.6, pos: 'center', allowFace: true },
  build(fx, ctx) {
    const base = String(fx.src).replace(/\.(json|png)$/, '');
    const meta = JSON.parse(readFileSync(ctx.resolveSrc(base + '.json'), 'utf8'));
    const crop = `data:image/png;base64,${readFileSync(ctx.resolveSrc(base + '-crop.png')).toString('base64')}`;
    const frame = `data:image/jpeg;base64,${readFileSync(ctx.resolveSrc(base + '-frame.jpg')).toString('base64')}`;
    const [bx, by, bw, bh] = meta.bbox;
    const c0 = [bx + bw / 2, by + bh / 2];
    const to = { x: 248, y: 900, s: 0.76, rot: -6, ...(fx.to || {}) };
    const L = Math.ceil(meta.length);

    // reci desno: ista velicina, najveca koja staje u textW
    const words = (fx.words || []).map((w) => ({ raw: w, txt: w.replace(/\*/g, '') }));
    let size = 132;
    while (size > 60 && words.some((w) => textWidth(w.txt, size, { kind: 'heavy' }) > fx.textW)) size -= 2;
    const cap = capHeight('heavy', size), lineH = size * 1.04;
    const subSize = 50, subLines = fx.sub ? wrap(fx.sub, subSize, fx.textW, { kind: 'body', weight: 500 }) : [];
    const subCap = capHeight('body', subSize), subLH = subSize * 1.3;
    const blockH = cap + (words.length - 1) * lineH + (subLines.length ? 46 + subCap + (subLines.length - 1) * subLH : 0);
    const top = to.y - blockH / 2;
    const id = 'hc';
    return {
      posY: 960,
      boxes: [{ label: 'pozadina', x: 0, y: 0, w: 1080, h: 1920 }, { label: 'tekst', text: true, x: fx.textX, y: top, w: fx.textW, h: blockH }],
      texts: [{ role: 'keyword', text: words.map((w) => w.txt).join(' ') + (fx.sub ? ' ' + fx.sub : '') }],
      frame(t, dur) {
        const kOut = easeIn(clamp01((t - (dur - 0.3)) / 0.3));
        if (kOut >= 1) return '';
        const kLine = easeInOut(clamp01(t / 0.38));                    // obris se iscrta
        const kBg = easeInOut(clamp01((t - 0.16) / 0.42));              // pozadina se otvori iz predmeta
        const kMv = easeInOut(clamp01((t - 0.26) / 0.48));             // predmet ide ulevo
        const kMvp = easeInOut(clamp01((t - 1 / 30 - 0.26) / 0.48));
        const fl = Math.sin(Math.max(0, t - 0.9) * 2.2) * 6 * clamp01((t - 0.9) / 0.5);   // blago lebdenje
        const pos = (k) => [c0[0] + (to.x - c0[0]) * k, c0[1] + (to.y - c0[1]) * k];
        const [hx, hy] = pos(kMv), [px, py] = pos(kMvp);
        const sc = 1 + (to.s - 1) * kMv, rot = to.rot * kMv;
        const mb = Math.min(12, Math.hypot(hx - px, hy - py) * 0.35);
        let o = `<defs>
<radialGradient id="${id}bg" cx="${to.x}" cy="${to.y}" r="1250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C['navy-light']}"/><stop offset="0.55" stop-color="${C.navy}"/><stop offset="1" stop-color="#0B1427"/></radialGradient>
<radialGradient id="${id}gl" cx="${to.x}" cy="${to.y}" r="430" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.gold}" stop-opacity="0.22"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>
<clipPath id="${id}cl"><circle cx="${r2(c0[0])}" cy="${r2(c0[1])}" r="${r2(10 + 1500 * kBg)}"/></clipPath>
<filter id="${id}sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="${r2(0.45 * kBg)}"/></filter>
<filter id="${id}glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
${mb > 0.4 ? `<filter id="${id}mb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${r2(mb * 0.6)} ${r2(mb * 0.4)}"/></filter>` : ''}
</defs>`;
        o += `<g opacity="${r2(1 - kOut)}" transform="translate(540 960) scale(${r2((1 + 0.05 * kOut) * 1000) / 1000}) translate(-540 -960)">`;
        if (kBg < 1) o += `<image href="${frame}" x="0" y="0" width="1080" height="1920"/>`;
        o += `<g clip-path="url(#${id}cl)"><rect width="1080" height="1920" fill="url(#${id}bg)"/><rect width="1080" height="1920" fill="url(#${id}gl)" opacity="${r2(kMv)}"/></g>`;
        // predmet + obris (isti transform)
        const tr = `translate(${r2(hx)} ${r2(hy + fl)}) rotate(${r2(rot)}) scale(${r2(sc * 1000) / 1000}) translate(${r2(-c0[0])} ${r2(-c0[1])})`;
        const dash = ` stroke-dasharray="${L} ${L}" stroke-dashoffset="${r2(L * (1 - kLine))}"`;
        o += `<g transform="${tr}"${mb > 0.4 ? ` filter="url(#${id}mb)"` : ''}>`;
        o += `<g filter="url(#${id}sh)"><image href="${crop}" x="${bx}" y="${by}" width="${bw}" height="${bh}"/></g>`;
        o += `<path d="${meta.path}" fill="none" stroke="${C.gold}" stroke-width="16" stroke-linejoin="round" opacity="${r2(0.55 * (1 - 0.4 * kMv))}" filter="url(#${id}glow)"${dash}/>`;
        o += `<path d="${meta.path}" fill="none" stroke="${C.gold}" stroke-width="${r2(7 / Math.max(0.6, sc))}" stroke-linejoin="round" stroke-linecap="round"${dash}/>`;
        o += '</g>';
        // reci jedna po jedna: ulaze zdesna iz zamucenja, blagi „back“
        const beats = fx._beats || [];
        words.forEach((w, i) => {
          const t0 = beats[i] ?? 0.5 + i * 0.35;
          if (t < t0) return;
          const k = clamp01((t - t0) / 0.4), kp = clamp01((t - 1 / 30 - t0) / 0.4);
          const e = easeOutBack(k, 1.3), ep = easeOutBack(kp, 1.3);
          const dx = (1 - e) * 90, by0 = top + cap + i * lineH;
          const bf = blurFilter(`${id}w${i}`, Math.min(10, Math.abs(e - ep) * 60), Math.min(3, Math.abs(e - ep) * 10));
          o += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(Math.min(1, k * 3))}"${bf.attr} transform="translate(${r2(dx)} 0)">`;
          // *x* = zlatno: rec po delovima
          let pen = fx.textX;
          for (const part of w.raw.split(/(\*[^*]+\*)/).filter(Boolean)) {
            const gold = part.startsWith('*'), txt = part.replace(/\*/g, '');
            o += textEl(txt, { x: pen, y: by0, size, kind: 'heavy', fill: gold ? C.gold : C.cream, anchor: 'start' });
            pen += textWidth(txt, size, { kind: 'heavy' });
          }
          o += '</g>';
        });
        // tekst u zagradi: reci se pale ravnomerno od beats[n] do beats[n+1]
        if (subLines.length) {
          const s0 = beats[words.length] ?? 1.8, s1 = beats[words.length + 1] ?? s0 + 0.9;
          const all = subLines.flatMap((ln, li) => ln.split(' ').map((x) => ({ x, li })));
          let pen = fx.textX, li0 = 0;
          all.forEach((w, j) => {
            if (w.li !== li0) { li0 = w.li; pen = fx.textX; }
            const t0 = s0 + ((s1 - s0) * j) / Math.max(1, all.length - 1);
            const ww = textWidth(w.x + ' ', subSize, { kind: 'body', weight: 500 });
            const k = easeOutSmooth(clamp01((t - t0) / 0.3));
            const y = top + cap + (words.length - 1) * lineH + 46 + subCap + w.li * subLH;
            if (k > 0) o += `<g opacity="${r2(k * 0.92)}" transform="translate(0 ${r2((1 - k) * 14)})">${textEl(w.x, { x: pen, y, size: subSize, kind: 'body', fill: C['gold-light'], anchor: 'start' })}</g>`;
            pen += ww;
          });
        }
        return o + '</g>';
      },
    };
  },
};
