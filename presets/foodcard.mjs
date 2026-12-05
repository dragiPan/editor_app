// Kartica namirnice u odbrojavanju (TOP lista): fotografija preko celog ekrana (udar zumom pa spor zum),
// zatamnjenje u sredini, veliki broj (#N, zlatni) i naziv (beli), Inter Black sa debelim crnim obrubom.
// Broj „udari“ na svoju rec, naziv na svoju. Pokriva ceo kadar, pa je ispod cist snimak (titlovi se ne vide).
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { imageInfo, cropFor } from '../lib/imgscan.mjs';
import { textEl, capHeight, fitText, r2, clamp01, easeIn, easeOutSmooth, easeOutBack, blurFilter } from '../lib/motion.mjs';

const BLACK = '#000000';

export default {
  name: 'foodcard',
  kind: 'overlay',
  doc: 'Namirnica iz TOP liste: puna fotografija (udar zumom), veliki zlatni #N i beli naziv (Inter Black, crni obrub). beats: [kad udari broj, kad udari naziv].',
  params: {
    src: 'fotografija namirnice (obavezno)', num: 'redni broj (obavezno)', name: 'naziv, npr. „Integralne grickalice“ (obavezno)',
    beats: '[sidro broja, sidro naziva] (podrazumevano 0,15 s i 0,7 s)', focus: '[fx, fy] 0-1: tacka slike koja ostaje u kadru (podrazumevano [0.5, 0.5])', crop: '[x, y, w, h] u px slike (umesto focus), npr. da se izbaci natpis sa ivice',
    dim: 'zatamnjenje 0-0,7 (podrazumevano 0,32)', fadeIn: 's pojave (podrazumevano 0,12; 0 = odmah, npr. da prekrije zalutali frejm na rezu)', cx: 'centar teksta x (podrazumevano 520: malo levo, dalje od dugmica TikTok/IG desno)', dur: 's',
  },
  defaults: { dim: 0.32, cx: 520, dur: 2.6, pos: 'center', allowFace: true },
  build(fx, ctx) {
    const warns = [];
    const file = ctx.resolveSrc(fx.src);
    const info = imageInfo(file);
    const foc = fx.focus || [0.5, 0.5];
    const crop = Array.isArray(fx.crop) ? fx.crop : cropFor(info.w, info.h, 9 / 16, null, [foc[0] * info.w, foc[1] * info.h]).crop;
    const prep = ctx.prepareImage(file, { crop, box: [1188, 2112] });
    if (prep.srcW < 800) warns.push(`slika je mala za ceo ekran (${prep.srcW}×${prep.srcH})`);
    const uri = `data:image/jpeg;base64,${readFileSync(prep.file).toString('base64')}`;
    const k = Math.max(1080 / prep.w, 1920 / prep.h);
    const iw = prep.w * k, ih = prep.h * k;

    const cx = Number(fx.cx) || 520;
    const numStr = `#${fx.num}`;
    const numSize = 330, numCap = capHeight('heavy', numSize);
    const name = fitText(String(fx.name).toUpperCase(), { kind: 'heavy', maxW: 800, maxSize: 172, minSize: 92, maxLines: 2, lineH: 1.02 });
    const nameCap = capHeight('heavy', name.size);
    const gap = 70;
    const blockH = numCap + gap + nameCap + (name.lines.length - 1) * name.lineH;
    const top = 900 - blockH / 2;                  // sredina bloka na y 900 (iznad titlova i UI-a na dnu)
    const numBase = top + numCap;
    const nameBase0 = numBase + gap + nameCap;
    const id = 'fc' + fx.num;
    return {
      posY: 960,
      warn: warns.join(' · ') || null,
      boxes: [{ label: 'pozadina', x: 0, y: 0, w: 1080, h: 1920 }, { label: 'natpis', text: true, x: cx - 420, y: top - 20, w: 840, h: blockH + 40 }],
      texts: [{ role: 'keyword', text: `${numStr} ${fx.name}` }],
      frame(t, dur) {
        const b0 = fx._beats?.[0] ?? 0.15, b1 = fx._beats?.[1] ?? 0.7;
        const kIn = easeOutSmooth(clamp01(t / 0.5));
        const kOut = easeIn(clamp01((t - (dur - 0.24)) / 0.24));
        const fi = fx.fadeIn ?? 0.12;
        const a = r2((fi > 0 ? clamp01(t / fi) : 1) * (1 - kOut));
        if (a <= 0) return '';
        // fotografija: udar 1,16 -> 1,0, pa spor zum do 1,05; na izlazu se blago uveca
        const s = (1.16 - 0.16 * kIn) * (1 + 0.05 * clamp01((t - 0.5) / Math.max(0.5, dur - 0.5))) * (1 + 0.06 * kOut);
        const ib = blurFilter(id + 'ib', (1 - kIn) * 14 + kOut * 8);
        let o = `<defs>${ib.def}<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="${r2(fx.dim * 0.6)}"/><stop offset="0.3" stop-color="#000" stop-opacity="${r2(fx.dim * 1.25)}"/><stop offset="0.65" stop-color="#000" stop-opacity="${r2(fx.dim * 1.25)}"/><stop offset="1" stop-color="#000" stop-opacity="${r2(fx.dim * 0.6)}"/></linearGradient></defs>`;
        o += `<g opacity="${a}">`;
        o += `<g${ib.attr} transform="translate(540 960) scale(${r2(s * 1000) / 1000}) translate(-540 -960)"><image href="${uri}" x="${r2((1080 - iw) / 2)}" y="${r2((1920 - ih) / 2)}" width="${r2(iw)}" height="${r2(ih)}" preserveAspectRatio="none"/></g>`;
        o += `<rect width="1080" height="1920" fill="url(#${id}g)"/>`;
        // broj: udar sa 2,1 -> 1 (back), nagib -9 -> -4, zamucenje u pokretu
        const kn = clamp01((t - b0) / 0.42), knp = clamp01((t - 1 / 30 - b0) / 0.42);
        if (t >= b0) {
          const sc = 2.1 - 1.1 * easeOutBack(kn, 1.7), scp = 2.1 - 1.1 * easeOutBack(knp, 1.7);
          const rot = -9 + 5 * easeOutSmooth(kn);
          const mb = Math.min(10, Math.abs(sc - scp) * 30);
          const bf = blurFilter(id + 'nb', mb);
          const cy = numBase - numCap / 2;
          o += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(Math.min(1, kn * 4))}"${bf.attr} transform="translate(${cx} ${r2(cy)}) rotate(${r2(rot)}) scale(${r2(sc * 1000) / 1000}) translate(${-cx} ${r2(-cy)})">`;
          o += textEl(numStr, { x: cx, y: numBase, size: numSize, kind: 'heavy', fill: C.gold, stroke: BLACK, strokeW: 15 });
          o += '</g>';
        }
        // naziv: red po red, udar 1,45 -> 1 odozdo
        name.lines.forEach((ln, i) => {
          const t0 = b1 + i * 0.12;
          if (t < t0) return;
          const kk = clamp01((t - t0) / 0.36), kkp = clamp01((t - 1 / 30 - t0) / 0.36);
          const sc = 1.45 - 0.45 * easeOutBack(kk, 1.4), scp = 1.45 - 0.45 * easeOutBack(kkp, 1.4);
          const by = nameBase0 + i * name.lineH, cy = by - nameCap / 2;
          const dy = (1 - easeOutSmooth(kk)) * 40;
          const bf = blurFilter(`${id}t${i}`, Math.min(8, Math.abs(sc - scp) * 40));
          o += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(Math.min(1, kk * 4))}"${bf.attr} transform="translate(${cx} ${r2(cy + dy)}) scale(${r2(sc * 1000) / 1000}) translate(${-cx} ${r2(-cy)})">`;
          o += textEl(ln.text, { x: cx, y: by, size: name.size, kind: 'heavy', fill: C.white, stroke: BLACK, strokeW: 11 });
          o += '</g>';
        });
        return o + '</g>';
      },
    };
  },
};
