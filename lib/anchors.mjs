// Sidra: efekat se vezuje za reci iz govora (spec 2.4, 2.5).

const DIAC = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', dž: 'dz' };
const ONES = { nula: 0, jedan: 1, jedna: 1, jedno: 1, jednu: 1, dva: 2, dve: 2, dvije: 2, tri: 3, cetiri: 4, pet: 5, sest: 6, sedam: 7, osam: 8, devet: 9 };
const TEENS = { deset: 10, jedanaest: 11, dvanaest: 12, trinaest: 13, cetrnaest: 14, petnaest: 15, sesnaest: 16, sedamnaest: 17, osamnaest: 18, devetnaest: 19 };
const TENS = { dvadeset: 20, trideset: 30, cetrdeset: 40, pedeset: 50, sezdeset: 60, sedamdeset: 70, osamdeset: 80, devedeset: 90 };
const HUND = { sto: 100, stotinu: 100, dvesta: 200, dvesto: 200, trista: 300, tristo: 300, cetiristo: 400, petsto: 500, sesto: 600, sedamsto: 700, osamsto: 800, devetsto: 900 };
const THOUS = new Set(['hiljadu', 'hiljada', 'hiljade']);

/** Tekst -> niz normalizovanih tokena (mala slova, bez dijakritika i interpunkcije, brojevi u cifre). */
export function tokens(text) {
  let s = String(text).toLowerCase();
  s = s.replace(/dž|[čćšžđ]/g, (c) => DIAC[c]);
  s = s.replace(/(\d)\.(\d{3})\b/g, '$1$2');                        // 5.200 -> 5200 (tacka za hiljade)
  s = s.replace(/(\d)[.,](\d)/g, (_, a, b) => `${a} zarez ${b}`);   // 84,6 / 84.6 -> 84 zarez 6
  s = s.replace(/[^a-z0-9\s]/g, ' ');
  const raw = s.split(/\s+/).filter(Boolean);
  return wordsToDigits(raw);
}

function wordsToDigits(arr) {
  const out = [];
  let i = 0;
  while (i < arr.length) {
    let j = i, val = 0, cur = 0, got = false;
    while (j < arr.length) {
      const w = arr[j];
      if (w in HUND) { cur += HUND[w]; } else if (w in TENS) { cur += TENS[w]; } else if (w in TEENS) { cur += TEENS[w]; }
      else if (w in ONES) { if (got && cur % 10 !== 0) break; cur += ONES[w]; }
      else if (THOUS.has(w)) { val += (cur || 1) * 1000; cur = 0; }
      else if (w === 'i' && got && j + 1 < arr.length && (arr[j + 1] in ONES || arr[j + 1] in TENS)) { j++; continue; }
      else break;
      got = true; j++;
    }
    if (got) { out.push(String(val + cur)); i = j; } else { out.push(arr[i]); i++; }
  }
  return out;
}

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, k) => k), cur = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

/** Indeks: za svaku rec njeni tokeni (jedna rec moze dati vise tokena, npr. "84,6"). */
export function buildIndex(words) {
  const toks = [];
  words.forEach((w, wi) => tokens(w.text).forEach((t) => toks.push({ t, wi })));
  return toks;
}

/** Svi kandidati za citat: [{score, w0, w1}], najbolji prvi. */
export function matchQuote(quote, words, index = buildIndex(words)) {
  const q = tokens(quote);
  if (!q.length || !index.length) return [];
  const qs = q.join(' ');
  const cands = [];
  for (const len of [q.length - 1, q.length, q.length + 1]) {
    if (len < 1) continue;
    for (let i = 0; i + len <= index.length; i++) {
      const win = index.slice(i, i + len);
      const score = sim(win.map((x) => x.t).join(' '), qs);
      if (score >= 0.4) cands.push({ score, w0: win[0].wi, w1: win[len - 1].wi });
    }
  }
  cands.sort((a, b) => b.score - a.score || a.w0 - b.w0);
  // ukloni preklapanja (zadrzi najbolji u svakom delu klipa)
  const kept = [];
  for (const c of cands) if (!kept.some((k) => c.w0 <= k.w1 + 1 && c.w1 >= k.w0 - 1)) kept.push(c);
  return kept;
}

/**
 * Resava sidro u sekunde.
 * a: { quote, edge, offset, n } | { cue, edge, offset } | { t } | broj
 * Vraca { t, conf, how, warn?, err?, cands? }
 */
export function resolveAnchor(a, cap, { duration, index } = {}) {
  if (a == null) return { err: 'nema sidra (at)' };
  if (typeof a === 'number') a = { t: a };
  const off = Number(a.offset || 0);
  const edge = a.edge || 'start';
  const pick = (s, e) => (edge === 'end' ? e : edge === 'middle' ? (s + e) / 2 : s);
  const clamp = (t) => Math.max(0, duration ? Math.min(duration, t) : t);
  if (a.t != null) return { t: clamp(Number(a.t) + off), conf: 1, how: `t=${a.t}` };
  if (a.cue != null) {
    const l = cap.lines.find((x) => x.i === Number(a.cue));
    if (!l) return { err: `nema reda [${a.cue}]` };
    return { t: clamp(pick(l.start, l.end) + off), conf: 1, how: `[${String(l.i).padStart(2, '0')}]`, line: l.i };
  }
  if (a.quote) {
    const all = matchQuote(a.quote, cap.words, index);
    if (!all.length) return { err: `citat "${a.quote}" nije nadjen`, conf: 0, cands: [] };
    const n = Math.max(1, Number(a.n || 1));
    let best = all[0];
    if (a.n) {
      const strong = all.filter((c) => c.score >= all[0].score - 0.05).sort((x, y) => x.w0 - y.w0);
      best = strong[n - 1] || all[0];
    } else if (all[1] && all[1].score >= all[0].score - 0.02 && all[0].score >= 0.65) {
      return { err: `"${a.quote}" se ponavlja; dodaj "n" ili "cue"`, conf: all[0].score, cands: all.slice(0, 3).map((c) => lineOf(cap, c.w0)) };
    }
    const w0 = cap.words[best.w0], w1 = cap.words[best.w1];
    const l0 = lineOf(cap, best.w0), l1 = lineOf(cap, best.w1);
    const how = l0 === l1 ? `[${String(l0).padStart(2, '0')}]` : `[${String(l0).padStart(2, '0')}-${String(l1).padStart(2, '0')}]`;
    const res = { t: clamp(pick(w0.start, w1.end) + off), conf: best.score, how, line: l0 };
    if (best.score < 0.65) return { ...res, t: undefined, err: `slab pogodak za "${a.quote}"`, cands: all.slice(0, 3).map((c) => lineOf(cap, c.w0)) };
    if (best.score < 0.85) res.warn = `pogodak ${best.score.toFixed(2)}: "${cap.words.slice(best.w0, best.w1 + 1).map((w) => w.text).join(' ')}"`;
    return res;
  }
  return { err: 'sidro mora imati quote, cue ili t' };
}

function lineOf(cap, wi) {
  const l = cap.lines.find((x) => wi >= x.w0 && wi <= x.w1);
  return l ? l.i : null;
}
