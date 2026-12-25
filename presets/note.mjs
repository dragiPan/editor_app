// Napomena sa zvezdicom („*koliko MISLIŠ da imaš“): ispravka onoga što je vlasnik rekao u kadru, domaći stil.
// Stil vlasnika (15. 12. 2026, za sve klipove): mala, sva bela, jedan red; to su podrazumevane vrednosti.
// Samo tekst (Inter Black, beli sa crnim obrubom, kao natpis u memecard), bez pozadine i bez animacije:
// pojavi se i nestane. `hl` = reči koje idu zlatno (naglasak). Lomi se sam u redove do širine maxW.
import { readFileSync } from 'node:fs';
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight } from '../lib/motion.mjs';

const BLACK = '#000000';
const SPACE = (size) => textWidth(' ', size, { kind: 'heavy' });

function wrap(words, size, maxW) {
  const lines = [];
  let cur = [];
  for (const w of words) {
    const next = [...cur, w];
    if (cur.length && textWidth(next.join(' '), size, { kind: 'heavy' }) > maxW) { lines.push(cur); cur = [w]; } else cur = next;
  }
  if (cur.length) lines.push(cur);
  return lines;
}

export default {
  name: 'note',
  kind: 'overlay',
  doc: 'Napomena sa zvezdicom (ispravka izgovorenog): mala, bela (crni obrub), jedan red iznad glave, tekst kako je napisan; bez pozadine i animacije (stil vlasnika 15. 12. 2026).',
  params: {
    text: 'tekst napomene, npr. „*Koliko MISLIŠ da imaš“ (obavezno; ostaje kako je napisan, naglasak velikim slovima; \\n = rucni prelom reda kad je oneLine: false)',
    hl: 'reci koje idu zlatno (opciono; vlasnik zeli sve belo, ne koristiti)',
    y: 'y centra bloka teksta (podrazumevano 330, iznad glave)', x: 'x centra bloka (podrazumevano 540 = sredina; npr. 250 = levo pored glave)',
    size: 'velicina slova (podrazumevano 34)', maxW: 'najveca sirina reda u px (podrazumevano 830)',
    oneLine: 'true = uvek jedan red, slova se smanje dok ne stane u maxW (podrazumevano true)', upper: 'true = sve velikim slovima (podrazumevano false)', dur: 's',
    emoji: 'PNG emotikona odmah iza poslednje reci (npr. assets/slike/emoji-uvela-ruza.png); trepce i stoji zajedno sa tekstom',
    blink: 'koliko puta trepne na pocetku da privuce paznju (podrazumevano 0); vidljiv od prvog frejma, posle treptanja stoji', blinkOn: 's vidljiv u jednom treptaju (podrazumevano 0,3)', blinkOff: 's sakriven (podrazumevano 0,15)',
  },
  defaults: { y: 330, size: 34, maxW: 830, oneLine: true, upper: false, blink: 0, blinkOn: 0.3, blinkOff: 0.15, dur: 3, pos: 'fixed', allowFace: false },
  build(fx, ctx) {
    const maxW = Number(fx.maxW), cx = Number(fx.x ?? 540), upper = fx.upper !== false;
    const hl = new Set((fx.hl || []).map((w) => (upper ? String(w).toUpperCase() : String(w))));
    const txt = upper ? String(fx.text).toUpperCase() : String(fx.text);
    const words = txt.split(/\s+/).filter(Boolean);
    let size = Number(fx.size);
    if (fx.oneLine) while (size > 20 && textWidth(words.join(' '), size, { kind: 'heavy' }) > maxW) size -= 1;
    const lines = fx.oneLine ? [words] : txt.split('\n').flatMap((part) => wrap(part.split(/\s+/).filter(Boolean), size, maxW));   // \n = rucni prelom
    const cap = capHeight('heavy', size), lineH = Math.round(size * 1.12), sw = Math.max(3.5, size * 0.1);
    const blockH = cap + (lines.length - 1) * lineH;
    const top = Number(fx.y) - blockH / 2;
    const sp = SPACE(size);
    const em = fx.emoji ? `data:image/png;base64,${readFileSync(ctx.resolveSrc(fx.emoji)).toString('base64')}` : null;
    const es = Math.round(size * 1.6), eg = Math.round(size * 0.14);
    let svg = '', maxLineW = 0;
    lines.forEach((ln, i) => {
      const base = top + cap + i * lineH;
      const last = em && i === lines.length - 1;
      const lw = textWidth(ln.join(' '), size, { kind: 'heavy' }) + (last ? eg + es : 0);   // tekst + emotikon centrirani zajedno
      maxLineW = Math.max(maxLineW, lw);
      let x = cx - lw / 2;
      for (const w of ln) {
        const clean = w.replace(/^[*„“"(]+|[.,!?:;“”")]+$/g, '');
        svg += textEl(w, { x, y: base, size, kind: 'heavy', anchor: 'start', fill: hl.has(clean) ? C.gold : C.white, stroke: BLACK, strokeW: sw });
        x += textWidth(w, size, { kind: 'heavy' }) + sp;
      }
      if (last) svg += `<image href="${em}" x="${cx + lw / 2 - es}" y="${base - cap / 2 - es / 2}" width="${es}" height="${es}"/>`;
    });
    return {
      boxes: [{ label: 'napomena', text: true, x: cx - maxLineW / 2 - sw, y: top - sw, w: maxLineW + 2 * sw, h: blockH + 2 * sw }],
      texts: [{ role: 'keyword', text: fx.text }],
      frame(t) {
        // treptanje: [vidljiv blinkOn, sakriven blinkOff] x blink, pa stalno vidljiv
        const n = Number(fx.blink) || 0, on = Number(fx.blinkOn), off = Number(fx.blinkOff);
        if (n > 0 && t < n * (on + off) && (t % (on + off)) >= on) return '';
        return svg;
      },
    };
  },
};
