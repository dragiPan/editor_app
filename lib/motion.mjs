// Karakter pokreta (spec 3.6) i pomocnici za raspored teksta u presetovima.
import { textWidth, wrap, font, esc } from './render.mjs';
import { C } from './brand.mjs';

export const IN = 0.4, OUT = 0.25;            // s
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3.2);   // blisko cubic-bezier(0.22, 1, 0.36, 1)
export const easeIn = (x) => Math.pow(clamp01(x), 2.2);
export const easeInOut = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const r2 = (x) => Math.round(x * 100) / 100;

/**
 * Stanje elementa u lokalnom vremenu t (0..dur): ulaz, drzanje, izlaz.
 * Vraca { a: providnost 0..1, p: napredak ulaza 0..1 (sa ease-out), q: napredak izlaza 0..1 }
 * delay: kasnjenje ulaza (za drugi element u istom efektu).
 */
export function phase(t, dur, { delay = 0, inDur = IN, outDur = OUT } = {}) {
  const tin = (t - delay) / inDur;
  const tout = (t - (dur - outDur)) / outDur;
  const p = easeOut(tin);
  const q = easeIn(tout);
  const a = r2(clamp01(tin <= 0 ? 0 : p) * (1 - q));
  return { a, p: r2(p), q: r2(q) };
}

/** Pomeraj pri ulazu (px), bez odskakanja. */
export const rise = (ph, dist = 28) => r2((1 - ph.p) * dist);

export const FONT = {
  display: "font-family=\"Playfair Display\" font-weight=\"800\"",
  body: "font-family=\"Inter\" font-weight=\"500\"",
  bodyReg: "font-family=\"Inter\" font-weight=\"400\"",
};

/** Visina velikih slova fonta (u px za datu velicinu). */
export function capHeight(kind, size, weight = 500) {
  const f = font(kind, weight);
  const ch = f.tables.os2?.sCapHeight || f.unitsPerEm * 0.7;
  return (ch / f.unitsPerEm) * size;
}

/**
 * Naslov koji staje u sirinu: krece od maxSize, smanjuje do minSize, pa lomi u najvise maxLines redova.
 * Vraca { size, lines:[{text,w}], lineH, height, ok }
 */
export function fitText(text, { kind = 'display', weight = 500, maxW, maxSize, minSize, maxLines = 2, lineH = 1.12, letterSpacing = 0 }) {
  const opts = { kind, weight, letterSpacing };
  for (let size = maxSize; size >= minSize; size -= 4) {
    const lines = wrap(text, size, maxW, opts);
    if (lines.length <= maxLines && lines.every((l) => textWidth(l, size, opts) <= maxW)) {
      return { size, lines: lines.map((l) => ({ text: l, w: textWidth(l, size, opts) })), lineH: size * lineH, height: size * lineH * lines.length, ok: true };
    }
  }
  const lines = wrap(text, minSize, maxW, opts);
  return { size: minSize, lines: lines.map((l) => ({ text: l, w: textWidth(l, minSize, opts) })), lineH: minSize * lineH, height: minSize * lineH * lines.length, ok: false };
}

/**
 * Tekst kao putanja (krive slova iz brend fonta, opentype.js): resvg ne ucitava fontove po frejmu (brzo),
 * a raspored je identican merenju (textWidth). x je centar (anchor middle), levo (start) ili desno (end); y je bazna linija.
 */
const pathCache = new Map();
// Sopstveni zapis putanje: opentype toPathData() ume da vrati NaN pri optimizaciji (nestaju slova).
const n2 = (v) => (Math.round(v * 100) / 100).toString();
function pathData(cmds) {
  let d = '';
  for (const c of cmds) {
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'Q') d += `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'C') d += `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`;
    else if (c.type === 'Z') d += 'Z';
  }
  return d;
}
export function textEl(str, { x, y, size, kind = 'display', fill = C.cream, anchor = 'middle', letterSpacing = 0, opacity = 1, weight, stroke, strokeW = 0 }) {
  const w8 = kind === 'display' ? 800 : kind === 'heavy' ? 900 : weight === 400 ? 400 : 500;
  const key = [str, kind, w8, size, letterSpacing].join('|');
  let rec = pathCache.get(key);
  if (!rec) {
    const f = font(kind === 'display' || kind === 'heavy' ? kind : 'body', w8);
    const glyphs = [...String(str)].map((ch) => f.charToGlyph(ch));
    const k = size / f.unitsPerEm;
    let pen = 0, d = '';
    glyphs.forEach((g, i) => {
      if (i > 0) { try { pen += (f.getKerningValue(glyphs[i - 1], g) || 0) * k; } catch { /* bez kerninga */ } pen += letterSpacing * size; }
      d += pathData(g.getPath(pen, 0, size).commands);
      pen += (g.advanceWidth ?? 0) * k;
    });
    rec = { d, w: pen };
    if (pathCache.size > 5000) pathCache.clear();
    pathCache.set(key, rec);
  }
  const x0 = anchor === 'middle' ? x - rec.w / 2 : anchor === 'end' ? x - rec.w : x;
  // stroke: obrub (npr. crni oko belog natpisa); crta se ispod ispune (paint-order), pa slova ne postaju tanja
  const st = stroke && strokeW > 0 ? ` stroke="${stroke}" stroke-width="${r2(strokeW * 2)}" stroke-linejoin="round" paint-order="stroke"` : '';
  return `<path transform="translate(${r2(x0)} ${r2(y)})" d="${rec.d}" fill="${fill}"${st}${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}

/** Srpski format broja: decimalni zarez, tacka za hiljade. */
export function fmtSr(x, decimals = 0) {
  const s = Math.abs(x).toFixed(decimals);
  const [i, d] = s.split('.');
  const ii = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (x < 0 ? '−' : '') + ii + (d ? ',' + d : '');
}

export { C, esc, textWidth };

// ---------- dinamicniji pokret (v1.6): brz, cist ulaz bez odskakanja ----------
/** ease-out "expo" (blisko cubic-bezier(0.16, 1, 0.3, 1)): brz start, mekano slaganje. */
export const easeOutExpo = (x) => { x = clamp01(x); return x === 1 ? 1 : 1 - Math.pow(2, -10 * x); };
/**
 * v1.10: mekani ulaz (ease-out quart). Expo je pomerao ~40 % puta u prvom frejmu i ~75 % do treceg,
 * pa je na 30 fps izgledalo kao trzaj pa puzanje („laguje“). Quart rasporedi pokret ravnomernije.
 */
export const easeOutSmooth = (x) => 1 - Math.pow(1 - clamp01(x), 4);
/** Prelaz napred-nazad bez trzaja (za pokrete u petlji i likove). */
export const easeSine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(x));
/** Mekan "overshoot" (back-out) za male skale (ikonice, tacke): s = koliko prebaci. */
export const easeOutBack = (x, s = 1.4) => { x = clamp01(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };

/**
 * Ulaz/izlaz sa skalom i zamucenjem. Vraca { a, s, dy, blur, k } za t u [0, dur].
 * from: pocetna skala (npr. 0.92 = raste, 1.06 = slegne se), rise: px odozdo, blur: px na pocetku.
 */
export function fxIn(t, dur, { delay = 0, inDur = 0.5, outDur = 0.28, from = 0.94, rise: r = 26, blur = 10, outTo = 1.03 } = {}) {
  const D = Math.max(inDur, 0.55);
  const ease = (tt) => easeOutSmooth((tt - delay) / D);
  const ki = ease(t);
  const ko = easeIn(clamp01((t - (dur - outDur)) / outDur));
  const a = r2((t < delay ? 0 : Math.min(1, ((t - delay) / D) * 2.4)) * (1 - ko));
  const s = r2((from + (1 - from) * ki) * (1 + (outTo - 1) * ko) * 1000) / 1000;
  // motion blur: pomeraj u ovom frejmu (px) -> zamucenje u pravcu kretanja (vertikalno)
  const v = Math.abs((ease(t) - ease(t - 1 / 30)) * r) + Math.abs(ease(t) - ease(t - 1 / 30)) * Math.abs(1 - from) * 400;
  const defocus = (1 - ki) * blur * 0.45 + ko * blur * 0.4;
  return { a, s, dy: r2((1 - ki) * r), blur: r2(defocus), mby: r2(Math.min(14, v * 0.55)), k: ki, ko };
}

/** Filter zamucenja (resvg podrzava feGaussianBlur); vraca { def, attr } ili prazno kad nema zamucenja. */
export function blurFilter(id, px, py = px) {
  if ((!px || px < 0.3) && (!py || py < 0.3)) return { def: '', attr: '' };
  const sd = Math.abs(px - py) < 0.05 ? `${r2(px)}` : `${r2(px || 0)} ${r2(py || 0)}`;
  return { def: `<filter id="${id}" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="${sd}"/></filter>`, attr: ` filter="url(#${id})"` };
}

/** Grupa sa ulazom: providnost, skala oko (cx, cy), pomeraj, zamucenje. */
export function wrapIn(inner, st, { cx = 540, cy = 960, id = 'g', tilt = 0 } = {}) {
  if (st.a <= 0) return '';
  const bf = blurFilter(id + 'b', st.blur, r2(Math.hypot(st.blur, st.mby || 0)));
  const tr = `translate(${cx} ${r2(cy + st.dy)}) rotate(${tilt}) scale(${st.s}) translate(${-cx} ${-cy})`;
  return `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${st.a}"${bf.attr} transform="${tr}">${inner}</g>`;
}

/**
 * Tekst koji ulazi rec po rec (kinetic): svaka rec izlazi odozdo iz maske linije, sa malim razmakom.
 * lines: [{text, w}], vraca SVG. x: centar, baseY: bazna linija prve linije.
 */
export function wordsReveal(lines, { x = 540, baseY, size, lineH, kind = 'display', fill = C.cream, t, delay = 0, stagger = 0.06, inDur = 0.45, id = 'w', anchor = 'middle', letterSpacing = 0 }) {
  let out = '', n = 0;
  lines.forEach((l, li) => {
    const words = l.text.split(' ');
    const lw = l.w;
    let pen = anchor === 'middle' ? x - lw / 2 : x;
    const y = baseY + li * lineH;
    const clipId = `${id}c${li}`;
    out += `<defs><clipPath id="${clipId}"><rect x="0" y="${r2(y - size * 1.05)}" width="1080" height="${r2(size * 1.4)}"/></clipPath></defs><g clip-path="url(#${clipId})">`;
    words.forEach((w) => {
      const ww = textWidth(w, size, { kind, weight: 500, letterSpacing });
      const sp = textWidth(' ', size, { kind, weight: 500, letterSpacing });
      const D = Math.max(inDur, 0.55), t0 = t - delay - n * stagger;
      const k = easeOutSmooth(t0 / D), kp = easeOutSmooth((t0 - 1 / 30) / D);
      const mb = Math.min(12, (k - kp) * size * 0.9 * 0.5);
      const bf = blurFilter(`${id}m${n}`, 0, mb);
      if (k > 0) out += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g transform="translate(0 ${r2((1 - k) * size * 0.9)})" opacity="${r2(Math.min(1, k * 1.6))}"${bf.attr}>${textEl(w, { x: pen, y, size, kind, fill, anchor: 'start', letterSpacing })}</g>`;
      pen += ww + sp; n++;
    });
    out += '</g>';
  });
  return out;
}
