// Registar presetova: svaki fajl u ovoj fascikli izvozi preset (ili niz presetova).
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
export const PRESETS = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs') && x !== 'index.mjs').sort()) {
  const mod = (await import(pathToFileURL(path.join(dir, f)).href)).default;
  for (const p of [].concat(mod)) PRESETS[p.name] = p;
}

/** Preset za efekat iz edit.json ("fx": "transition" + "type" je isto sto i "fx": type). */
export function presetFor(fx) {
  const name = fx.fx === 'transition' ? fx.type : fx.fx;
  const p = PRESETS[name];
  if (!p) throw new Error(`Nepoznat efekat "${name}". Postoje: ${Object.keys(PRESETS).join(', ')}`);
  return p;
}
