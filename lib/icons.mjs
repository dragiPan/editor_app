// Linijske ikonice (Lucide/Tabler, mreza 24 x 24): unutrasnjost SVG-a za ugradnju u presete.
import { readFileSync, existsSync } from 'node:fs';
import { rel } from './util.mjs';

const cache = new Map();
export function iconInner(name) {
  if (cache.has(name)) return cache.get(name);
  const [set, n] = name.includes(':') ? name.split(':') : ['lucide', name];
  const cands = [rel('assets', 'ikonice', set, `${n}.svg`), rel('brand', 'icons', set, `${n}.svg`)];
  const f = cands.find((c) => existsSync(c));
  if (!f) throw new Error(`Nema ikonice "${name}". Skini je: node rkv.mjs asset icon ${set}:${n}`);
  const svg = readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const inner = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).trim();
  cache.set(name, inner);
  return inner;
}

/** Ikonica na (x, y) (gornji levi ugao), velicine px, linija 1,5 u mrezi (glavni fajl 6.1). */
export function iconAt(name, { x, y, size, color, stroke = 1.5 }) {
  return `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${iconInner(name)}</g>`;
}
