// Brza analiza slika (za materijale u klipu): format, rotacija sa telefona, lica i osoba, glavni deo i koliko
// je centriran, boje, osvetljenje, ostrina, sta model vidi, predlog isecanja. Izlaz: kratak tekst za Claude.
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { rel, ensureDir, readJson, writeJson, hash } from './util.mjs';
import { imageSize } from './img.mjs';
import { renderPng, esc } from './render.mjs';

const IMG_RE = /\.(jpe?g|png|webp|gif|bmp|tiff?|heic)$/i;
const VERSION = 3;

// ---------- EXIF orijentacija (JPEG) ----------
export function exifOrientation(buf) {
  if (!(buf[0] === 0xff && buf[1] === 0xd8)) return 1;
  const i = buf.indexOf(Buffer.from('Exif\0\0'));
  if (i < 0 || i > 65536) return 1;
  const t = i + 6, le = buf.toString('ascii', t, t + 2) === 'II';
  const r16 = (p) => (le ? buf.readUInt16LE(p) : buf.readUInt16BE(p));
  const r32 = (p) => (le ? buf.readUInt32LE(p) : buf.readUInt32BE(p));
  try {
    const ifd = t + r32(t + 4), n = r16(ifd);
    for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (r16(e) === 0x0112) return r16(e + 8) || 1; }
  } catch { /* ostecen EXIF */ }
  return 1;
}
const ORIENT_VF = { 1: '', 2: 'hflip', 3: 'hflip,vflip', 4: 'vflip', 5: 'transpose=0', 6: 'transpose=1', 7: 'transpose=3', 8: 'transpose=2' };
const swaps = (o) => o >= 5 && o <= 8;

/** Info o slici u uspravnom polozaju (posle EXIF rotacije). */
export function imageInfo(file) {
  const buf = readFileSync(file);
  let s;
  try { s = imageSize(buf); } catch {
    const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,codec_name', '-of', 'csv=p=0', file], { encoding: 'utf8' });
    const [codec, w, h] = r.stdout.trim().split(',');
    s = { w: Number(w), h: Number(h), mime: codec };
  }
  const o = exifOrientation(buf);
  return { w: swaps(o) ? s.h : s.w, h: swaps(o) ? s.w : s.h, rawW: s.w, rawH: s.h, orient: o, mime: s.mime, bytes: buf.length };
}

/** Dekodira uspravnu sliku u RGB tacno w x h (ffmpeg, bez auto-rotacije: rotiramo sami po EXIF-u). */
export function decodeRgb(file, w, h, { orient = 1, crop = null } = {}) {
  const vf = [ORIENT_VF[orient], crop ? `crop=${crop[2]}:${crop[3]}:${crop[0]}:${crop[1]}` : '', `scale=${w}:${h}:flags=area`, 'format=rgb24'].filter(Boolean).join(',');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-noautorotate', '-i', file, '-frames:v', '1', '-vf', vf, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28, windowsHide: true });
  if (r.status !== 0 || r.stdout.length < w * h * 3) throw new Error(`ne mogu da procitam sliku ${path.basename(file)}: ${String(r.stderr).slice(-200)}`);
  return r.stdout;
}

/**
 * Pripremljena slika za kadar: uspravna, iseceena (crop u px uspravne slike), smanjena da stane u box.
 * Vraca { file, w, h } (kes u cacheDir/img). Sinhrono (ffmpeg).
 */
export function prepareImage(file, { crop = null, box = [1080, 1920], cacheDir }) {
  const info = imageInfo(file);
  const c = crop || [0, 0, info.w, info.h];
  const k = Math.min(1, box[0] / c[2], box[1] / c[3]);
  const w = Math.max(2, Math.round((c[2] * k) / 2) * 2), h = Math.max(2, Math.round((c[3] * k) / 2) * 2);
  const st = statSync(file);
  const out = path.join(ensureDir(path.join(cacheDir, 'img')), `${hash([file, st.size, st.mtimeMs, c, w, h])}.jpg`);
  if (!existsSync(out)) {
    const vf = [ORIENT_VF[info.orient], crop ? `crop=${c[2]}:${c[3]}:${c[0]}:${c[1]}` : '', `scale=${w}:${h}:flags=lanczos`].filter(Boolean).join(',');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-noautorotate', '-i', file, '-frames:v', '1', '-vf', vf, '-q:v', '2', out], { windowsHide: true });
    if (r.status !== 0) throw new Error(`priprema slike nije uspela: ${String(r.stderr).slice(-200)}`);
  }
  return { file: out, w, h, srcW: c[2], srcH: c[3] };
}

// ---------- modeli ----------
let ortP = null, faceS = null, clsS = null, labels = null;
const ort = async () => (ortP ||= import('onnxruntime-node').then((m) => m.default));
async function faceSession() { return (faceS ||= (await ort()).InferenceSession.create(rel('models', 'ultraface-rfb-320.onnx'), { logSeverityLevel: 3 })); }
async function clsSession() { return (clsS ||= (await ort()).InferenceSession.create(rel('models', 'mobilenetv2-12.onnx'), { logSeverityLevel: 3 })); }

/** Bilinearno uzorkovanje regiona [x0,y0,w,h] RGB slike u ciljnu velicinu, sa letterbox-om (sivo). */
function sample(rgb, W, H, reg, tw, th, letterbox = true) {
  const out = new Uint8Array(tw * th * 3).fill(127);
  const [rx, ry, rw, rh] = reg;
  const k = letterbox ? Math.min(tw / rw, th / rh) : null;
  const ow = letterbox ? rw * k : tw, oh = letterbox ? rh * k : th;
  const ox = (tw - ow) / 2, oy = (th - oh) / 2;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const u = (x - ox) / ow, v = (y - oy) / oh;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const sx = Math.min(W - 1, Math.floor(rx + u * rw)), sy = Math.min(H - 1, Math.floor(ry + v * rh));
    const si = (sy * W + sx) * 3, di = (y * tw + x) * 3;
    out[di] = rgb[si]; out[di + 1] = rgb[si + 1]; out[di + 2] = rgb[si + 2];
  }
  return { px: out, map: (bx, by) => [rx + ((bx * tw - ox) / ow) * rw, ry + ((by * th - oy) / oh) * rh] };
}

const iou = (a, b) => { const x0 = Math.max(a.x, b.x), y0 = Math.max(a.y, b.y), x1 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.min(a.y + a.h, b.y + b.h); const i = Math.max(0, x1 - x0) * Math.max(0, y1 - y0); return i / (a.w * a.h + b.w * b.h - i || 1); };

async function detectFaces(rgb, W, H) {
  const s = await faceSession(); const O = await ort();
  const regions = [[0, 0, W, H]];
  if (H > W * 1.15) regions.push([0, 0, W, Math.round(H * 0.55)]);         // uspravna: gornji deo vece rezolucije (cela figura)
  if (W > H * 1.15) regions.push([0, 0, Math.round(W * 0.55), H], [Math.round(W * 0.45), 0, Math.round(W * 0.55), H]);
  const all = [];
  for (const reg of regions) {
    const { px, map } = sample(rgb, W, H, reg, 320, 240);
    const plane = 320 * 240, data = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) { data[i] = (px[i * 3] - 127) / 128; data[plane + i] = (px[i * 3 + 1] - 127) / 128; data[2 * plane + i] = (px[i * 3 + 2] - 127) / 128; }
    const r = await s.run({ input: new O.Tensor('float32', data, [1, 3, 240, 320]) });
    const sc = r.scores.data, bx = r.boxes.data;
    for (let i = 0; i < sc.length / 2; i++) if (sc[i * 2 + 1] > 0.75) {
      const [x0, y0] = map(bx[i * 4], bx[i * 4 + 1]), [x1, y1] = map(bx[i * 4 + 2], bx[i * 4 + 3]);
      if (x1 - x0 > 6) all.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, s: sc[i * 2 + 1] });
    }
  }
  all.sort((a, b) => b.s - a.s);
  const keep = [];
  for (const f of all) if (!keep.some((k) => iou(k, f) > 0.25 || (f.x >= k.x - 4 && f.x + f.w <= k.x + k.w + 4 && f.y >= k.y - 4 && f.y + f.h <= k.y + k.h + 4))) keep.push(f);
  // glavno lice: verovatnoca modela × oblik (lice je uze nego sto je visoko, h/w ~1,15-1,7) × polozaj (vise u kadru)
  // (lazni pogoci: stomak, sake, odrazi su cesto kvadratni i nize)
  const maxA = Math.max(...keep.map((f) => f.w * f.h), 1);
  const plaus = (f) => { const r = f.h / f.w; return f.s * (r >= 1.12 && r <= 1.75 ? 1 : 0.55) * (1 - 0.45 * ((f.y + f.h / 2) / H)) * (0.55 + 0.45 * Math.sqrt((f.w * f.h) / maxA)); };
  return keep.filter((f) => f.w * f.h > (W * H) / 4000).map((f) => ({ ...f, p: plaus(f) })).sort((a, b) => b.p - a.p).slice(0, 6);
}

async function classify(rgb, W, H) {
  const s = await clsSession(); const O = await ort();
  labels ||= readFileSync(rel('models', 'imagenet-synset.txt'), 'utf8').split('\n').map((l) => l.replace(/^n\d+\s+/, '').split(',')[0].trim());
  const side = Math.min(W, H);
  const { px } = sample(rgb, W, H, [Math.round((W - side) / 2), Math.round((H - side) / 2), side, side], 224, 224, false);
  const plane = 224 * 224, data = new Float32Array(3 * plane);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let i = 0; i < plane; i++) for (let c = 0; c < 3; c++) data[c * plane + i] = (px[i * 3 + c] / 255 - mean[c]) / std[c];
  const r = await s.run({ input: new O.Tensor('float32', data, [1, 3, 224, 224]) });
  const lg = Array.from(r.output.data), mx = Math.max(...lg), ex = lg.map((v) => Math.exp(v - mx)), sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((v, i) => ({ label: labels[i], p: v / sum })).sort((a, b) => b.p - a.p).slice(0, 3);
}

// ---------- slika bez modela: boje, svetlo, ostrina, istaknuti deo ----------
function toLab(r, g, b) {
  const f = (c) => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))];
}

function colorName(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2 / 255, s = mx === mn ? 0 : (mx - mn) / 255 / (1 - Math.abs(2 * l - 1) || 1);
  let h = 0;
  if (mx !== mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360; }
  if (l < 0.13) return 'crna';
  if (l > 0.9 && s < 0.3) return 'bela';
  if (s < 0.14) return l < 0.4 ? 'tamnosiva' : l < 0.7 ? 'siva' : 'svetlosiva';
  if (h < 15 || h >= 345) return l < 0.35 ? 'bordo' : s < 0.45 ? 'roze-braon' : 'crvena';
  if (h < 40) return l < 0.45 ? 'braon' : s < 0.5 ? 'bež' : 'narandzasta';
  if (h < 65) return l < 0.4 ? 'maslinasta' : s < 0.45 ? 'bež' : 'zuta';
  if (h < 160) return l < 0.3 ? 'tamnozelena' : 'zelena';
  if (h < 200) return 'tirkizna';
  if (h < 255) return l < 0.3 ? 'teget' : 'plava';
  if (h < 290) return 'ljubicasta';
  return 'roze';
}

function pixelStats(rgb, W, H) {
  const n = W * H;
  let sumL = 0, sumL2 = 0;
  const luma = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = 0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2]; luma[i] = v; sumL += v; sumL2 += v * v; }
  const mean = sumL / n, std = Math.sqrt(sumL2 / n - mean * mean);
  // ostrina: varijansa laplasijana
  let lv = 0, lc = 0, lm = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; const L = 4 * luma[i] - luma[i - 1] - luma[i + 1] - luma[i - W] - luma[i + W]; lm += L; lv += L * L; lc++; }
  const lap = lv / lc - (lm / lc) ** 2;
  // dominantne boje: k-means (k=4) na uzorku
  const pts = []; const step = Math.max(1, Math.floor(n / 3000));
  for (let i = 0; i < n; i += step) pts.push([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]);
  let cent = [pts[0], pts[Math.floor(pts.length / 3)], pts[Math.floor((2 * pts.length) / 3)], pts[pts.length - 1]].map((p) => [...p]);
  let assign = new Array(pts.length).fill(0);
  for (let it = 0; it < 8; it++) {
    assign = pts.map((p) => { let b = 0, bd = 1e9; cent.forEach((c, k) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
    cent = cent.map((c, k) => { const m = pts.filter((_, i) => assign[i] === k); return m.length ? [0, 1, 2].map((j) => m.reduce((s, p) => s + p[j], 0) / m.length) : c; });
  }
  const counts = cent.map((_, k) => assign.filter((a) => a === k).length);
  const colors = cent.map((c, k) => ({ name: colorName(...c), hex: '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(), share: counts[k] / pts.length })).sort((a, b) => b.share - a.share).filter((c) => c.share > 0.06);
  // ravne povrsine (snimak ekrana / grafika)
  let flat = 0; for (let i = 0; i < n - 1; i += 2) if (rgb[i * 3] === rgb[i * 3 + 3] && rgb[i * 3 + 1] === rgb[i * 3 + 4] && rgb[i * 3 + 2] === rgb[i * 3 + 5]) flat++;
  return { mean, std, lap, colors, flat: flat / (n / 2) };
}

/** Istaknuti deo (frequency-tuned saliency u Lab): okvir glavnog dela i teziste. */
function saliency(rgb, W, H) {
  const n = W * H, lab = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const [L, a, b] = toLab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]); lab[i * 3] = L; lab[i * 3 + 1] = a; lab[i * 3 + 2] = b; }
  const mean = [0, 1, 2].map((c) => { let s = 0; for (let i = 0; i < n; i++) s += lab[i * 3 + c]; return s / n; });
  const S = new Float32Array(n);
  let tot = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = [0, 0, 0], cnt = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = Math.min(W - 1, Math.max(0, x + dx)), yy = Math.min(H - 1, Math.max(0, y + dy)); const j = (yy * W + xx) * 3; a[0] += lab[j]; a[1] += lab[j + 1]; a[2] += lab[j + 2]; cnt++; }
    const v = (a[0] / cnt - mean[0]) ** 2 + (a[1] / cnt - mean[1]) ** 2 + (a[2] / cnt - mean[2]) ** 2;
    S[y * W + x] = v; tot += v;
  }
  const thr = (2 * tot) / n;
  const xs = [], ys = []; let cx = 0, cy = 0, m = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = S[y * W + x]; if (v > thr) { xs.push(x); ys.push(y); cx += x * v; cy += y * v; m += v; } }
  if (!xs.length) return null;
  xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
  const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
  return { box: { x: q(xs, 0.05), y: q(ys, 0.05), w: q(xs, 0.95) - q(xs, 0.05) + 1, h: q(ys, 0.95) - q(ys, 0.05) + 1 }, cx: cx / m, cy: cy / m, area: xs.length / n };
}

// ---------- odnos stranica, isecanje ----------
const ASPECTS = [['1:1', 1], ['4:5', 4 / 5], ['3:4', 3 / 4], ['2:3', 2 / 3], ['9:16', 9 / 16], ['5:4', 5 / 4], ['4:3', 4 / 3], ['3:2', 3 / 2], ['16:9', 16 / 9]];
function aspectName(w, h) {
  const r = w / h; const [n, v] = ASPECTS.reduce((b, a) => (Math.abs(a[1] - r) < Math.abs(b[1] - r) ? a : b));
  const near = Math.abs(v - r) / v < 0.03;
  return `${near ? n : `≈${n}`} ${r < 0.97 ? 'uspravna' : r > 1.03 ? 'polozena' : 'kvadrat'}`;
}

/** Najveci isecak odnosa a (w/h) koji sadrzi subj (ako moze), centriran na fokus. */
export function cropFor(W, H, a, subj, focus) {
  let cw = W, ch = Math.round(W / a);
  if (ch > H) { ch = H; cw = Math.round(H * a); }
  const fx = focus ? focus[0] : W / 2, fy = focus ? focus[1] : H / 2;
  let x = Math.round(fx - cw / 2), y = Math.round(fy - ch / 2);
  if (subj) {                      // pomeri da subjekt (glava!) bude unutra
    if (subj.x < x) x = Math.floor(subj.x); if (subj.x + subj.w > x + cw) x = Math.ceil(subj.x + subj.w - cw);
    if (subj.y < y) y = Math.floor(subj.y); if (subj.y + subj.h > y + ch) y = Math.ceil(subj.y + subj.h - ch);
  }
  x = Math.max(0, Math.min(W - cw, x)); y = Math.max(0, Math.min(H - ch, y));
  const fits = !subj || (subj.x >= x - 1 && subj.y >= y - 1 && subj.x + subj.w <= x + cw + 1 && subj.y + subj.h <= y + ch + 1);
  // parne vrednosti, ali nikad van slike (zaokruzivanje navise je davalo npr. 2422 za sliku visoku 2421)
  const ew = Math.floor(cw / 2) * 2, eh = Math.floor(ch / 2) * 2;
  return { crop: [Math.min(Math.round(x / 2) * 2, W - ew), Math.min(Math.round(y / 2) * 2, H - eh), ew, eh].map((v) => Math.max(0, v)), fits };
}

const pct = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`;
const describeName = (f) => path.basename(f).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Analiza jedne slike -> objekat (kesira se po velicini i vremenu fajla). */
export async function scanImage(file) {
  const info = imageInfo(file);
  const k = 640 / Math.max(info.w, info.h);
  const w = Math.max(2, Math.round(info.w * Math.min(1, k))), h = Math.max(2, Math.round(info.h * Math.min(1, k)));
  const rgb = decodeRgb(file, w, h, { orient: info.orient });
  const sx = info.w / w;
  const faces = (await detectFaces(rgb, w, h)).map((f) => ({ x: Math.round(f.x * sx), y: Math.round(f.y * sx), w: Math.round(f.w * sx), h: Math.round(f.h * sx), s: +f.s.toFixed(2) }));
  const cls = await classify(rgb, w, h);
  const sw = Math.round(w / 4), shh = Math.round(h / 4);
  const small = decodeRgb(file, Math.max(2, sw), Math.max(2, shh), { orient: info.orient });
  const st = pixelStats(rgb, w, h);
  const sal = saliency(small, Math.max(2, sw), Math.max(2, shh));
  const ss = info.w / Math.max(2, sw);
  const salBox = sal ? { x: Math.round(sal.box.x * ss), y: Math.round(sal.box.y * ss), w: Math.round(sal.box.w * ss), h: Math.round(sal.box.h * ss) } : null;
  // glavni deo: osoba (iz najveceg lica) ili istaknuti deo slike
  let subject = null, subjKind = 'istaknut deo';
  if (faces.length) {
    const f = faces[0];
    const x0 = Math.max(0, f.x - 1.1 * f.w), x1 = Math.min(info.w, f.x + 2.1 * f.w);
    const y0 = Math.max(0, f.y - 0.45 * f.h), y1 = Math.min(info.h, f.y + 7.6 * f.h);
    subject = { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
    subjKind = f.h / info.h > 0.28 ? 'osoba (krupni plan lica)' : y1 >= info.h - 2 && f.h / info.h > 0.11 ? 'osoba (do pojasa/grudi)' : 'osoba (cela ili vecim delom)';
  } else if (salBox) subject = salBox;
  const focus = faces.length ? [faces[0].x + faces[0].w / 2, faces[0].y + faces[0].h * 0.9] : sal ? [sal.cx * ss, sal.cy * ss] : null;
  const center = subject ? [(subject.x + subject.w / 2) / info.w - 0.5, (subject.y + subject.h / 2) / info.h - 0.5] : [0, 0];
  // isecanje: glava mora da ostane (za osobu: lice + malo iznad), za ostalo: istaknuti deo
  const clampBox = (b) => { if (!b) return b; const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), x1 = Math.min(info.w, b.x + b.w), y1 = Math.min(info.h, b.y + b.h); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
  const keep = clampBox(faces.length ? { x: faces[0].x - faces[0].w * 0.35, y: faces[0].y - faces[0].h * 0.5, w: faces[0].w * 1.7, h: faces[0].h * 2.2 } : salBox);
  const crops = {};
  for (const [n, a] of [['4:5', 4 / 5], ['1:1', 1], ['9:16', 9 / 16]]) crops[n] = cropFor(info.w, info.h, a, keep, focus);
  return {
    v: VERSION, file: path.basename(file), name: describeName(file),
    w: info.w, h: info.h, orient: info.orient, mime: info.mime, bytes: info.bytes,
    aspect: aspectName(info.w, info.h), mp: (info.w * info.h) / 1e6,
    bright: st.mean, contrast: st.std, sharp: st.lap * (640 / Math.max(w, h)), colors: st.colors.slice(0, 3), flat: st.flat,
    faces, subject, subjKind, center, cls, crops,
  };
}

function summary(r, i) {
  const L = [];
  const mb = r.bytes / 1e6;
  const light = r.bright < 70 ? 'tamna' : r.bright > 170 ? 'svetla' : 'srednje svetla';
  const sharp = r.sharp < 40 ? 'mutna' : r.sharp < 120 ? 'umereno ostra' : 'ostra';
  L.push(`[${i}] ${r.file} — „${r.name}“`);
  L.push(`    ${r.w}×${r.h} ${String(r.mime).replace('image/', '').toUpperCase()} (${r.aspect}, ${r.mp.toFixed(1).replace('.', ',')} MP, ${mb.toFixed(1).replace('.', ',')} MB)${r.orient !== 1 ? ` · EXIF rotacija ${r.orient} (alat je ispravlja sam)` : ''} · ${sharp} · ${light}, kontrast ${r.contrast < 35 ? 'nizak' : r.contrast > 65 ? 'visok' : 'srednji'}`);
  L.push(`    boje: ${r.colors.map((c) => `${c.name} ${c.hex} ${Math.round(c.share * 100)}%`).join(', ')}${r.flat > 0.45 ? ' · mnogo ravnih povrsina (verovatno snimak ekrana ili grafika)' : ''}`);
  if (r.faces.length) {
    const f = r.faces[0];
    L.push(`    lica: ${r.faces.length}${r.faces.length > 1 ? ' (glavno je najverovatnije pravo lice)' : ''} · glavno x ${f.x}-${f.x + f.w}, y ${f.y}-${f.y + f.h} (${Math.round((f.h / r.h) * 100)}% visine slike)${r.faces.length > 1 ? ` · ostali: ${r.faces.slice(1).map((o) => `x ${o.x}-${o.x + o.w}, y ${o.y}-${o.y + o.h}`).join('; ')} (mozda lazni)` : ''} → ${r.subjKind}`);
  } else L.push(`    lica: nema · glavni deo: ${r.subject ? `x ${r.subject.x}-${r.subject.x + r.subject.w}, y ${r.subject.y}-${r.subject.y + r.subject.h}` : 'nejasan (ravna slika)'}`);
  const [dx, dy] = r.center;
  const pos = Math.abs(dx) < 0.07 && Math.abs(dy) < 0.07 ? 'centriran' : `${Math.abs(dx) >= 0.07 ? (dx < 0 ? 'levo' : 'desno') : ''}${Math.abs(dx) >= 0.07 && Math.abs(dy) >= 0.07 ? '-' : ''}${Math.abs(dy) >= 0.07 ? (dy < 0 ? 'gore' : 'dole') : ''}`;
  L.push(`    glavni deo: ${pos} (dx ${pct(dx)}, dy ${pct(dy)}) · ${r.cls[0].p < 0.35 ? 'model sadrzaja: nesiguran (oslanjaj se na naziv)' : `model vidi (okvirno): ${r.cls.filter((c) => c.p >= 0.15).map((c) => `${c.label} ${Math.round(c.p * 100)}%`).join(', ')}`}`);
  const cr = (n) => `${n} [${r.crops[n].crop.join(', ')}]${r.crops[n].fits ? '' : ' (⚠ glava/glavni deo ne staje ceo)'}`;
  const big = Math.max(r.w / 600, r.h / 820);
  L.push(`    isecanje (glava u kadru): ${cr('4:5')} · ${cr('1:1')} · ${cr('9:16')} · u kartici do 600×820: ${big >= 1 ? `smanjenje ${big.toFixed(1).replace('.', ',')}× (ok)` : `⚠ mala slika, uvecanje ${(1 / big).toFixed(2).replace('.', ',')}×`}`);
  return L.join('\n');
}

/** Pregled svih slika (JEDNA slika): sicicice sa licem (crveno), glavnim delom (zuto) i isecanjem 4:5 (plavo). */
async function contactSheet(dir, results, outFile) {
  const TH = 300, pad = 16, head = 26;
  let x = pad; const cells = [];
  for (const r of results) { const tw = Math.round((r.w / r.h) * TH); cells.push({ r, x, tw }); x += tw + pad; }
  // prelom u redove do ~1500 px
  const rows = []; let row = [], wsum = pad;
  for (const c of cells) { if (row.length && wsum + c.tw + pad > 1500) { rows.push(row); row = []; wsum = pad; } row.push(c); wsum += c.tw + pad; }
  if (row.length) rows.push(row);
  const Wd = Math.max(...rows.map((rw) => rw.reduce((s, c) => s + c.tw + pad, pad))), Hd = pad + rows.length * (TH + head + pad);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}"><rect width="100%" height="100%" fill="#1c1d21"/>`;
  rows.forEach((rw, ri) => {
    let cx = pad; const y = pad + ri * (TH + head + pad);
    rw.forEach((c, ci) => {
      const r = c.r, k = TH / r.h;
      const rgb = decodeRgb(path.join(dir, r.file), c.tw, TH, { orient: r.orient });
      // u PNG preko resvg: napravimo malu BMP-ish data sliku? jednostavnije: ffmpeg u PNG
      const png = spawnSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${c.tw}x${TH}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: rgb, maxBuffer: 1 << 26 }).stdout;
      svg += `<image href="data:image/png;base64,${png.toString('base64')}" x="${cx}" y="${y + head}" width="${c.tw}" height="${TH}"/>`;
      const B = (b, col, dash = '') => `<rect x="${cx + b.x * k}" y="${y + head + b.y * k}" width="${b.w * k}" height="${b.h * k}" fill="none" stroke="${col}" stroke-width="2"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
      if (r.subject) svg += B(r.subject, '#DEAE45');
      r.faces.forEach((f) => { svg += B(f, '#ff4d4d'); });
      const [a, b, w, h] = r.crops['4:5'].crop; svg += B({ x: a, y: b, w, h }, '#4aa3ff', '6 4');
      svg += `<text x="${cx}" y="${y + 18}" font-family="Inter" font-weight="500" font-size="16" fill="#DEAE45">${esc(`[${results.indexOf(r) + 1}] ${r.name}`.slice(0, Math.max(8, Math.floor(c.tw / 8.5))))}</text>`;
      cx += c.tw + pad; void ci;
    });
  });
  svg += '</svg>';
  writeFileSync(outFile, renderPng(svg).asPng());
}

/** Skenira fasciklu (ili jedan fajl); kes u cacheFile. Vraca { text, results, sheet }. */
export async function scanDir(target, { cacheFile, sheetFile } = {}) {
  const isDir = statSync(target).isDirectory();
  const dir = isDir ? target : path.dirname(target);
  const files = isDir ? readdirSync(dir).filter((f) => IMG_RE.test(f) && !f.startsWith('_')).sort((a, b) => a.localeCompare(b)) : [path.basename(target)];
  const cache = cacheFile && existsSync(cacheFile) ? readJson(cacheFile) : {};
  const results = [];
  for (const f of files) {
    const st = statSync(path.join(dir, f));
    const key = `${f}|${st.size}|${st.mtimeMs}|${VERSION}`;
    if (!cache[key]) cache[key] = await scanImage(path.join(dir, f));
    results.push(cache[key]);
  }
  // stare verzije brisi samo kad se skenira cela fascikla (sken jednog fajla ne sme da obrise ostale)
  if (cacheFile) writeJson(cacheFile, isDir ? Object.fromEntries(Object.entries(cache).filter(([k]) => results.some((r) => k === `${r.file}|${statSync(path.join(dir, r.file)).size}|${statSync(path.join(dir, r.file)).mtimeMs}|${VERSION}`))) : cache);
  const L = results.map((r, i) => summary(r, i + 1));
  // parovi pre/posle
  const pre = results.find((r) => /\b(before|pre)\b/i.test(r.name)), posle = results.find((r) => /\b(after|posle|poslije)\b/i.test(r.name));
  if (pre && posle) L.push(`\npar pre/posle: „${pre.file}“ + „${posle.file}“ → preset beforeafter (isecanje 4:5 sa glavom u kadru radi sam)`);
  if (sheetFile && results.length) { await contactSheet(dir, results, sheetFile); L.push(`pregled slika: ${path.basename(sheetFile)} (crveno lice, zuto glavni deo, plavo isecanje 4:5)`); }
  return { text: L.join('\n'), results };
}

/** Sinhrono: rezultat skena iz kesa (za plan/presete), po imenu fajla. */
export function cachedScan(cacheFile, fileName) {
  if (!cacheFile || !existsSync(cacheFile)) return null;
  const c = readJson(cacheFile);
  const hits = Object.entries(c).filter(([k]) => k.startsWith(fileName + '|'));
  return hits.length ? hits[hits.length - 1][1] : null;
}
