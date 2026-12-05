// Naslov: Playfair 800 na navy traci/kartici, kruna lezi na prvom slovu i pada nalevo (glavni fajl 2.6, 9.3).
import { C, crownResting, crownBox } from '../lib/brand.mjs';
import { font } from '../lib/render.mjs';
import { fitText, textEl, capHeight, r2, fxIn, wrapIn, wordsReveal, easeOutSmooth } from '../lib/motion.mjs';

export default {
  name: 'title',
  kind: 'overlay',
  doc: 'Naslov (Playfair 800, krem) na navy traci 70%, opciono oznaka iznad i kruna na prvom slovu.',
  params: {
    text: 'tekst naslova, do 6 reci (obavezno)',
    label: 'mala oznaka iznad, do 3 reci (opciono)',
    pos: 'auto (izbegava lice) | top | center | broj (y centra)',
    crown: 'hang (na prvom slovu) | straight (uspravno iznad) | false',
    bg: 'band (traka preko cele sirine) | card | full (ceo kadar, samo gde nema titlova)',
    dur: 'trajanje u s ako nema "until"',
  },
  defaults: { pos: 'auto', crown: 'hang', bg: 'band', dur: 3, maxSize: 120, minSize: 88 },
  // za auto raspored: manji naslov (do 64 px) ako ne staje pored lica
  shrink: (fx) => (fx.minSize > 64 ? { ...fx, maxSize: Math.max(72, fx.maxSize - 12), minSize: Math.max(64, fx.minSize - 8) } : null),
  build(fx, ctx) {
    const hang = fx.crown === 'hang';
    const maxW = 816 - (hang ? 70 : 0);
    const fit = fitText(fx.text, { kind: 'display', maxW, maxSize: fx.maxSize || 120, minSize: fx.minSize || 88, maxLines: 2 });
    const size = fit.size;
    const cap = capHeight('display', size);
    const labelSize = 38;
    // kruna na prvom slovu se izdize iznad slova (~0,95 sirine krune): oznaka ide iznad nje, sa razmakom
    // labelY: oznaka stoji odvojeno na zadatoj visini (npr. iznad glave), naslov na svom mestu
    const sepLabel = fx.label && typeof fx.labelY === 'number';
    const labelGap = fx.label && !sepLabel ? (hang ? 34 + Math.round(Math.max(48, size * 0.62) * 0.95) : 30) : 0;
    const labelH = fx.label && !sepLabel ? capHeight('body', labelSize) : 0;
    const crownW = Math.max(48, Math.round(size * 0.62));
    const straightH = fx.crown === 'straight' ? crownW + 28 : 0;
    const blockH = straightH + labelH + labelGap + cap + (fit.lines.length - 1) * fit.lineH + size * 0.22;
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'top' ? 470 : 820;
    const top = Math.round(cy - blockH / 2);
    const padY = size > 96 ? 56 : 44;
    const maxLineW = Math.max(...fit.lines.map((l) => l.w));
    const firstBase = top + straightH + labelH + labelGap + cap;

    // Tacka oslonca krune: gornji levi ugao prvog slova prve linije.
    const f = font('display');
    const g = f.charToGlyph(fit.lines[0].text[0]);
    const lsb = ((g.leftSideBearing ?? g.xMin ?? 0) / f.unitsPerEm) * size;
    const firstX = 540 - fit.lines[0].w / 2 + lsb;
    const firstTop = firstBase - cap;

    const bg = fx.bg || 'band';
    const bandY0 = top - padY, bandY1 = top + blockH + padY;
    const boxes = [
      { label: 'naslov', text: true, x: 540 - maxLineW / 2, y: firstTop, w: maxLineW, h: blockH - straightH - labelH - labelGap },
      bg === 'full' ? { label: 'pozadina', x: 0, y: 0, w: 1080, h: 1920 } : bg === 'card'
        ? { label: 'kartica', x: 540 - maxLineW / 2 - 56, y: bandY0, w: maxLineW + 112, h: bandY1 - bandY0 }
        : { label: 'traka', x: 0, y: bandY0, w: 1080, h: bandY1 - bandY0 },
    ];
    if (hang) boxes.push({ label: 'kruna', x: firstX - crownW * 0.75, y: firstTop - crownW * 0.95, w: crownW, h: crownW });
    const sepSize = fx.labelSize || 46;
    if (fx.label) boxes.push(sepLabel ? { label: 'oznaka', text: true, x: 540 - 330, y: fx.labelY - sepSize, w: 660, h: sepSize * 1.4 } : { label: 'oznaka', text: true, x: 540 - 300, y: top + straightH, w: 600, h: labelH });

    return {
      posY: cy,
      boxes,
      texts: [{ role: 'title', text: fx.text, ok: fit.ok }, ...(fx.label ? [{ role: 'label', text: fx.label }] : [])],
      frame(t, dur) {
        // izlaz: cela grupa nestaje uz blago zamucenje i rast (profesionalan izlaz, bez skakanja)
        const ex = fxIn(t, dur, { inDur: 0.001, from: 1, rise: 0, blur: 8, outDur: 0.3, outTo: 1.02 });
        const k = easeOutSmooth(t / 0.5);
        let s = '';
        if (bg === 'full') s += `<rect width="1080" height="1920" fill="${C.navy}" opacity="${r2(0.7 * Math.min(1, t / 0.3))}"/>`;
        else if (bg === 'card') { const w = (maxLineW + 112) * k; s += `<rect x="${r2(540 - w / 2)}" y="${bandY0}" width="${r2(w)}" height="${bandY1 - bandY0}" rx="32" fill="${C.navy}" opacity="0.7"/>`; }
        else { const w = 1080 * k; s += `<rect x="${r2(540 - w / 2)}" y="${bandY0}" width="${r2(w)}" height="${bandY1 - bandY0}" fill="${C.navy}" opacity="0.7"/>`; }
        if (fx.label) { const pl = fxIn(t, dur + 10, { delay: 0.08, inDur: 0.45, rise: 14, blur: 6, from: 1 }); s += `<g opacity="${pl.a}" transform="translate(0 ${pl.dy})">${sepLabel ? textEl(fx.label.toUpperCase(), { x: 540, y: fx.labelY + capHeight('body', sepSize) / 2, size: sepSize, kind: 'body', fill: C['gold-light'], letterSpacing: 0.1 }) : textEl(fx.label.toUpperCase(), { x: 540, y: top + straightH + labelH, size: labelSize, kind: 'body', fill: C['gold-light'], letterSpacing: 0.08 })}</g>`; }
        s += wordsReveal(fit.lines, { x: 540, baseY: firstBase, size, lineH: fit.lineH, t, delay: 0.14, stagger: 0.07, inDur: 0.5, id: 'tt' + Math.round(firstBase) });
        const nW = fit.lines.reduce((n, l) => n + l.text.split(' ').length, 0);
        const pc = fxIn(t, dur + 10, { delay: 0.2 + nW * 0.07, inDur: 0.45, rise: -12, blur: 4, from: 0.9 });
        if (hang && pc.a > 0) s += `<g opacity="${pc.a}" transform="translate(0 ${pc.dy})">${crownResting({ on: [firstX, firstTop], side: 'left', s: (crownW * pc.s) / 91.41, rot: 16, over: 0.35, gap: 2, fill: C.gold })}</g>`;
        if (fx.crown === 'straight' && pc.a > 0) s += `<g opacity="${pc.a}" transform="translate(0 ${pc.dy})">${crownBox({ x: 540 - crownW / 2, y: top, w: crownW, fill: C.gold })}</g>`;
        return wrapIn(s, ex, { cx: 540, cy: (bandY0 + bandY1) / 2, id: 'tx' + Math.round(firstBase) });
      },
    };
  },
};
