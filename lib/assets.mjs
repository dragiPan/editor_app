// Skidanje asseta iz besplatnih biblioteka (bez API kljuca): Open Library (omoti knjiga), Openverse (slike i zvuk,
// ukljucuje Wikimedia Commons, Flickr CC, Freesound...), Lucide/Tabler (ikonice). Svaki fajl se upisuje u assets/izvori.json.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, ensureDir, readJson, writeJson, run } from './util.mjs';
import { renderPng, esc } from './render.mjs';
import { imageSize } from './img.mjs';

const UA = 'RoutineKingVideo/0.1 (lokalni alat za montazu reelsa)';
const A = (...p) => path.join(ROOT, 'assets', ...p);
const CANDS = A('_kandidati.json');
const LOG = A('izvori.json');

export const slug = (s) => String(s).toLowerCase().replace(/dž|[čćšžđ]/g, (c) => ({ č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', dž: 'dz' })[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'fajl';

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} za ${url}`);
  return r.json();
}
async function getBuf(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} za ${url}`);
  return { buf: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') || '' };
}
const extFor = (type, url) => (/png/.test(type) ? 'png' : /jpe?g/.test(type) ? 'jpg' : /webp/.test(type) ? 'webp' : /svg/.test(type) ? 'svg' : /mpeg|mp3/.test(type) ? 'mp3' : /ogg/.test(type) ? 'ogg' : /wav/.test(type) ? 'wav' : /flac/.test(type) ? 'flac' : (url.match(/\.(\w{3,4})(?:\?|$)/) || [, 'bin'])[1].toLowerCase());

function logSource(entry) {
  const log = existsSync(LOG) ? readJson(LOG) : [];
  const i = log.findIndex((x) => x.file === entry.file);
  if (i >= 0) log[i] = entry; else log.push(entry);
  writeJson(LOG, log);
}

/** Mreza kandidata (jedna slika za Claude): broj, naslov, velicina. */
async function candidateSheet(cands) {
  const TW = 220, TH = 300, cols = 4, pad = 16, head = 54;
  const rows = Math.ceil(cands.length / cols);
  const Wd = pad + cols * (TW + pad), Hd = pad + rows * (TH + head + pad);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}"><rect width="100%" height="100%" fill="#1c1d21"/>`;
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    const x = pad + (i % cols) * (TW + pad), y = pad + Math.floor(i / cols) * (TH + head + pad);
    try {
      const { buf } = await getBuf(c.thumb);
      const s = imageSize(buf);
      const k = Math.min(TW / s.w, TH / s.h), w = s.w * k, h = s.h * k;
      svg += `<image href="data:${s.mime};base64,${buf.toString('base64')}" x="${x + (TW - w) / 2}" y="${y + (TH - h) / 2}" width="${w}" height="${h}"/>`;
    } catch { svg += `<rect x="${x}" y="${y}" width="${TW}" height="${TH}" fill="#333"/>`; }
    svg += `<text x="${x}" y="${y + TH + 22}" font-family="Inter" font-weight="500" font-size="18" fill="#DEAE45">${i + 1}. ${esc(String(c.title).slice(0, 20))}</text>`;
    svg += `<text x="${x}" y="${y + TH + 44}" font-family="Inter" font-size="14" fill="#aaa">${esc(String(c.note || '').slice(0, 30))}</text>`;
  }
  svg += '</svg>';
  ensureDir(A());
  const f = A('_kandidati.png');
  writeFileSync(f, renderPng(svg).asPng());
  return f;
}

/** Omot sa Google Books po ISBN-u (veliki, ~1200 px); null ako Google nema omot (mala zamenska slika). */
async function googleCover(isbn) {
  const base = `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=1`;
  try {
    const { buf } = await getBuf(`${base}&fife=w300`);
    const s = imageSize(buf);
    if (buf.length < 6000 || s.mime === 'image/gif' || s.w < 150) return null;
    return { thumb: `${base}&fife=w300`, full: `${base}&fife=w1400`, ratio: s.h / s.w };
  } catch { return null; }
}

export async function searchBook(query, { author } = {}) {
  const q = new URLSearchParams({ q: query, limit: '8', fields: 'key,title,author_name,first_publish_year,cover_i,isbn,language' });
  if (author) q.set('author', author);
  const j = await getJson(`https://openlibrary.org/search.json?${q}`);
  const docs = j.docs.slice(0, 8);
  const cands = [];
  // 1) veliki omoti sa Google Books po ISBN-ovima prva dva dela (razna izdanja, i prevodi)
  for (const d of docs.slice(0, 2)) {
    const isbns = (d.isbn || []).filter((x) => x.length === 13).slice(0, 10);
    const found = (await Promise.all(isbns.map(async (isbn) => ({ isbn, g: await googleCover(isbn) })))).filter((x) => x.g && x.g.ratio > 1.2 && x.g.ratio < 1.8);
    for (const { isbn, g } of found.slice(0, 6)) cands.push({
      kind: 'knjige', title: d.title, author: (d.author_name || []).join(', '), year: d.first_publish_year, isbn,
      thumb: g.thumb, full: g.full, source: `https://books.google.com/books?vid=ISBN${isbn}`,
      license: 'omot knjige (Google Books); prikaz knjige o kojoj se govori', note: `ISBN ${isbn} · veliki`, name: slug(d.title),
    });
  }
  // 2) Open Library omoti (manji, ~500 px) kao rezerva
  for (const d of docs.filter((x) => x.cover_i).slice(0, 12 - cands.length)) cands.push({
    kind: 'knjige', title: d.title, author: (d.author_name || []).join(', '), year: d.first_publish_year,
    thumb: `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`, full: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
    source: `https://openlibrary.org${d.key}`, license: 'omot knjige (Open Library); prikaz knjige o kojoj se govori',
    note: `Open Library · mali`, name: slug(d.title),
  });
  writeJson(CANDS, cands);
  const sheet = cands.length ? await candidateSheet(cands) : null;
  return { cands, sheet };
}

export async function searchImage(query, { page = 1 } = {}) {
  const q = new URLSearchParams({ q: query, page_size: '12', page: String(page), license_type: 'commercial,modification', mature: 'false' });
  const j = await getJson(`https://api.openverse.org/v1/images/?${q}`);
  const cands = j.results.slice(0, 12).map((r) => ({
    kind: 'slike', title: r.title || r.id, thumb: r.thumbnail, full: r.url, source: r.foreign_landing_url,
    license: `${String(r.license).toUpperCase()} ${r.license_version || ''}`.trim(), creator: r.creator, provider: r.source,
    note: `${r.width || '?'}×${r.height || '?'} ${String(r.license).toUpperCase()}`, name: slug(`${query}-${r.id.slice(0, 6)}`),
  }));
  writeJson(CANDS, cands);
  const sheet = cands.length ? await candidateSheet(cands) : null;
  return { cands, sheet };
}

export async function searchSfx(query, { maxDur = 8 } = {}) {
  const q = new URLSearchParams({ q: query, page_size: '20', license_type: 'commercial', mature: 'false' });
  const j = await getJson(`https://api.openverse.org/v1/audio/?${q}`);
  const cands = j.results.filter((r) => !r.duration || r.duration <= maxDur * 1000).slice(0, 12).map((r) => ({
    kind: 'zvuk', title: r.title || r.id, full: r.url, source: r.foreign_landing_url,
    license: `${String(r.license).toUpperCase()} ${r.license_version || ''}`.trim(), creator: r.creator, provider: r.source,
    dur: r.duration ? r.duration / 1000 : null, tags: (r.tags || []).slice(0, 6).map((t) => t.name), filetype: r.filetype,
    name: slug(`${query}-${r.id.slice(0, 6)}`),
  }));
  writeJson(CANDS, cands);
  return { cands };
}

/** Skida kandidata n (1..) iz poslednje pretrage. */
export async function getCandidate(n, name) {
  if (!existsSync(CANDS)) throw new Error('Nema poslednje pretrage. Prvo: asset book|image|sfx "<upit>"');
  const c = readJson(CANDS)[n - 1];
  if (!c) throw new Error(`Nema kandidata ${n}`);
  const { buf, type } = await getBuf(c.full);
  const ext = extFor(type, c.full);
  const file = A(c.kind, `${slug(name || c.name)}.${ext}`);
  ensureDir(path.dirname(file));
  writeFileSync(file, buf);
  let info = '';
  if (c.kind === 'zvuk') {
    try { const { peakTime } = await import('./sfxgen.mjs'); const p = peakTime(file); info = `${p.dur.toFixed(2)} s, najglasnije na ${p.peak.toFixed(2)} s`; } catch { info = '?'; }
  } else { try { const s = imageSize(buf); info = `${s.w}×${s.h}`; } catch { info = type; } }
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
  logSource({ file: relFile, title: c.title, author: c.author || c.creator || '', license: c.license, source: c.source, url: c.full, provider: c.provider || (c.kind === 'knjige' ? 'openlibrary' : ''), date: new Date().toISOString().slice(0, 10) });
  return { file: relFile, info, cand: c };
}

export async function getIcon(spec) {
  const [set, name] = spec.includes(':') ? spec.split(':') : ['lucide', spec];
  const url = set === 'tabler' ? `https://cdn.jsdelivr.net/npm/@tabler/icons@3.24.0/icons/outline/${name}.svg` : `https://cdn.jsdelivr.net/npm/lucide-static@0.460.0/icons/${name}.svg`;
  const { buf } = await getBuf(url);
  const file = A('ikonice', set, `${name}.svg`);
  ensureDir(path.dirname(file));
  writeFileSync(file, buf);
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
  logSource({ file: relFile, title: name, license: set === 'tabler' ? 'MIT (Tabler Icons)' : 'ISC (Lucide)', source: url, url, provider: set, date: new Date().toISOString().slice(0, 10) });
  return { file: relFile };
}

export async function getUrl(url, name) {
  const { buf, type } = await getBuf(url);
  const ext = extFor(type, url);
  const kind = /^image/.test(type) ? 'slike' : /^audio/.test(type) ? 'zvuk' : 'ostalo';
  const file = A(kind, `${slug(name || path.basename(new URL(url).pathname).replace(/\.\w+$/, ''))}.${ext}`);
  ensureDir(path.dirname(file));
  writeFileSync(file, buf);
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
  logSource({ file: relFile, title: name || '', license: 'PROVERITI (preuzeto sa URL-a)', source: url, url, provider: new URL(url).hostname, date: new Date().toISOString().slice(0, 10) });
  return { file: relFile };
}

export function listAssets() {
  return existsSync(LOG) ? readJson(LOG) : [];
}
void readFileSync;
