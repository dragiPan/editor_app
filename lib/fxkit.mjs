// Alati za motion dizajn u presetima: puls u ritmu muzike, rafal cestica, sjaj koji prelazi preko oblika.
// Sve je deterministicko (isti frejm = ista slika), pa radi sa zamucenjem u pokretu po podfrejmovima.
import { C } from './brand.mjs';
import { r2, clamp01, easeOutSmooth } from './motion.mjs';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/**
 * Puls u ritmu: 1 na udarac, pa eksponencijalno opada. tg = vreme u klipu (s), grid = { beat0, period }.
 * Vraca 0..1 (0 kad nema mreze).
 */
export function beatPulse(tg, grid, decay = 0.16) {
  if (!grid || !grid.period) return 0;
  const k = (tg - grid.beat0) / grid.period;
  if (k < 0) return 0;
  const ph = (k - Math.floor(k)) * grid.period;
  return Math.exp(-ph / decay);
}

/** Mreza taktova iz parametara efekta: { bpm, beat0 } ili { period, beat0 }. */
export function gridOf(fx) {
  const period = fx.period ? Number(fx.period) : fx.bpm ? 60 / Number(fx.bpm) : 0;
  return period ? { period, beat0: Number(fx.beat0 || 0) } : null;
}

/**
 * Rafal cestica iz tacke (x, y): krugovi, kvadratici i iskrice u brend bojama; lete napolje, usporavaju, padaju, blede.
 * tt = vreme od rafala (s). n, speed (px/s), spread (rad, oko ugla dir), life (s).
 */
export function burst(x, y, tt, { n = 22, speed = 900, seed = 1, life = 0.7, size = 9, dir = 0, spread = Math.PI * 2, gravity = 900, colors = [C.gold, C.cream, C['gold-light'], C.white] } = {}) {
  if (tt < 0 || tt > life) return '';
  const rnd = rng(seed * 977 + 31);
  let o = '';
  for (let i = 0; i < n; i++) {
    const a = dir - spread / 2 + rnd() * spread;
    const v = speed * (0.35 + rnd() * 0.65);
    const lf = life * (0.55 + rnd() * 0.45);
    const shape = rnd();
    const col = colors[Math.floor(rnd() * colors.length)];
    const sz = size * (0.5 + rnd());
    const spin = (rnd() - 0.5) * 900;
    if (tt > lf) continue;
    const drag = 3.2;
    const d = (v / drag) * (1 - Math.exp(-drag * tt));      // usporavanje (otpor vazduha)
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 0.5 * gravity * tt * tt * 0.5;
    const k = tt / lf;
    const s = sz * (k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2));
    if (s <= 0.2) continue;
    if (shape < 0.45) o += `<circle cx="${r2(px)}" cy="${r2(py)}" r="${r2(s * 0.6)}" fill="${col}"/>`;
    else if (shape < 0.8) o += `<rect x="${r2(px - s / 2)}" y="${r2(py - s / 2)}" width="${r2(s)}" height="${r2(s)}" rx="${r2(s * 0.2)}" fill="${col}" transform="rotate(${r2(spin * tt)} ${r2(px)} ${r2(py)})"/>`;
    else { const q = s * 1.6, w = q * 0.22; o += `<path transform="translate(${r2(px)} ${r2(py)}) rotate(${r2(spin * tt)})" d="M0 ${r2(-q)}Q${r2(w)} ${r2(-w)} ${r2(q)} 0Q${r2(w)} ${r2(w)} 0 ${r2(q)}Q${r2(-w)} ${r2(w)} ${r2(-q)} 0Q${r2(-w)} ${r2(-w)} 0 ${r2(-q)}Z" fill="${col}"/>`; }
  }
  return o;
}

/**
 * Sjaj koji prelazi preko oblika (dijagonalna svetla traka), u clipPath-u datog oblika.
 * clipInner: SVG oblik (npr. <rect .../>), box: {x,y,w,h}, k: 0..1 napredak prelaza.
 */
export function shine(id, clipInner, box, k, { width = 0.22, opacity = 0.55, angle = 22 } = {}) {
  if (k <= 0 || k >= 1) return '';
  const e = easeOutSmooth(clamp01(k));
  const span = box.w + box.h;
  const cx = box.x - box.h * 0.6 + e * (span + box.h * 0.2);
  const bw = Math.max(30, box.w * width);
  return `<defs><clipPath id="${id}"> ${clipInner}</clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="${opacity}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
    + `<g clip-path="url(#${id})"><rect x="${r2(cx - bw / 2)}" y="${r2(box.y - box.h)}" width="${r2(bw)}" height="${r2(box.h * 3)}" fill="url(#${id}g)" transform="rotate(${angle} ${r2(cx)} ${r2(box.y + box.h / 2)})"/></g>`;
}
