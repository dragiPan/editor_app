// Lik „Klijenti“ (IG highlight, docs/Routine King Design.md 6.2) kao zglobna figura za animacije.
// Geometrija je izmerena sa assets/brend/highlight-02-klijenti.png (1080 px platno), ishodiste = sredina kukova:
//   linija 30 (zaobljeni krajevi i spojevi), glava = prsten (r 30 po sredini linije) na y -218,
//   ramena = precka na y -147,5 od x -75 do 75, ruke vise sa krajeva precke, telo = dve linije na x ±25 do kukova,
//   precka u kukovima na y 0, noge od (±25, 0) do y 139. Kruna: kanonska, nakrivo udesno 16°, siroka ~0,85 glave.
// Uglovi udova: od pravca nadole, pozitivno = ka desnoj strani ekrana (stepeni). Lakat/koleno su relativni.
import { C, crownPlaced, crownCentered } from './brand.mjs';
import { r2, clamp01 } from './motion.mjs';
import { iconInner } from './icons.mjs';

export const G = { sw: 30, headR: 30, headY: -218, shY: -147.5, shX: 75, tX: 25, upper: 62, fore: 58, thigh: 72, shin: 67, neckY: -165 };
export const FIG_H = 218 + 45 + 139 + 15; // vrh glave do dna stopala (~417)

const rad = (d) => (d * Math.PI) / 180;
const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p, v, l) => [p[0] + v[0] * l, p[1] + v[1] * l];
const rot = (p, c, d) => { const s = Math.sin(rad(d)), co = Math.cos(rad(d)); const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; };
const P = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${r2(p[0])} ${r2(p[1])}`).join('');

export const POSE = {
  x: 0, y: 0, k: 1, flip: 1, sy: 1, lean: 0, head: 0, headDy: 0,
  armL: [-4, 0], armR: [4, 0], legL: [-2, 0], legR: [2, 0],
  crown: 1, crownDx: 0, crownDy: 0, crownRot: null, crownFree: false, opacity: 1,
};

/** Linearna interpolacija poza (brojevi i nizovi). */
export function mixPose(a, b, u) {
  const o = { ...a };
  for (const key of Object.keys(b)) {
    const va = a[key], vb = b[key];
    if (Array.isArray(vb)) o[key] = vb.map((x, i) => (va?.[i] ?? x) + (x - (va?.[i] ?? x)) * u);
    else if (typeof vb === 'number' && typeof va === 'number') o[key] = va + (vb - va) * u;
    else o[key] = u < 0.5 ? va : vb;
  }
  return o;
}

/**
 * Poza u trenutku t iz kljucnih poza: kf = [{ t, ease?, ...poza }], izmedju njih glatko (sinus).
 * Pre prve: prva; posle poslednje: poslednja.
 */
export function poseAt(kf, t, base = POSE) {
  let p = { ...base, ...kf[0] };
  for (let i = 0; i < kf.length - 1; i++) {
    const A = kf[i], B = kf[i + 1];
    if (t >= A.t && t <= B.t) {
      const u = (t - A.t) / Math.max(1e-6, B.t - A.t);
      const e = B.ease ? B.ease(u) : 0.5 - 0.5 * Math.cos(Math.PI * u);
      const pa = { ...base, ...collect(kf, i) }, pb = { ...base, ...collect(kf, i + 1) };
      return mixPose(pa, pb, e);
    }
  }
  if (t > kf[kf.length - 1].t) p = { ...base, ...collect(kf, kf.length - 1) };
  return p;
}
// kljucna poza nasledjuje vrednosti iz prethodnih (ne mora da ponavlja sve)
function collect(kf, i) { const o = {}; for (let j = 0; j <= i; j++) Object.assign(o, kf[j]); delete o.t; delete o.ease; return o; }

/** Tacke lika u lokalnim koordinatama (pre skaliranja i polozaja). */
export function joints(p) {
  const hip = [0, 0];
  const up = (q) => rot(q, hip, p.lean);
  const shL = up([-G.shX, G.shY]), shR = up([G.shX, G.shY]);
  const tL = up([-G.tX, G.shY]), tR = up([G.tX, G.shY]);
  const hipL = up([-G.tX, 0]), hipR = up([G.tX, 0]);
  const arm = (s, [a, e]) => { const A = a - p.lean; const el = add(s, dir(A), G.upper); return [s, el, add(el, dir(A + e), G.fore)]; };
  const leg = (h, [a, kn]) => { const kneeP = add(h, dir(a), G.thigh); return [h, kneeP, add(kneeP, dir(a + kn), G.shin)]; };
  const neck = up([0, G.neckY]);
  const head = rot(up([0, G.headY + p.headDy]), neck, p.head);
  return { shL, shR, tL, tR, hipL, hipR, armL: arm(shL, p.armL), armR: arm(shR, p.armR), legL: leg(hipL, p.legL), legR: leg(hipR, p.legR), head, neck };
}

/** Polozaj ruke (sake) lika u koordinatama platna. */
export function handPos(p, side = 'R') {
  const J = joints(p);
  const h = side === 'R' ? J.armR[2] : J.armL[2];
  return toWorld(p, h);
}
export function headPos(p) { return toWorld(p, joints(p).head); }
export function toWorld(p, [x, y]) {
  const fy = (y - footY()) * p.sy + footY();
  return [p.x + x * p.k * p.flip, p.y + fy * p.k];
}
const footY = () => G.thigh + G.shin;

/**
 * SVG lika. color: boja linija (zlatna na navy). Kruna: p.crown (providnost), pomeraj crownDx/Dy;
 * crownFree: kruna je odvojena od glave (pada ili lebdi) i ne prati nagib glave.
 */
export function drawFigure(p, { color = C.gold, crown = true, extra = '' } = {}) {
  if (p.opacity <= 0 || Math.abs(p.k) < 0.01 || Math.abs(p.flip) < 0.01) return '';
  const J = joints(p);
  const sw = G.sw;
  let s = '';
  // ramena + ruke kao jedna putanja (zaobljen spoj u uglu kao na piktogramu)
  s += `<path d="${P([J.armL[2], J.armL[1], J.armL[0], J.shR, J.armR[1], J.armR[2]])}"/>`;
  // telo + noge
  s += `<path d="${P([J.tL, J.hipL, J.legL[1], J.legL[2]])}"/>`;
  s += `<path d="${P([J.tR, J.hipR, J.legR[1], J.legR[2]])}"/>`;
  s += `<path d="${P([J.hipL, J.hipR])}"/>`;
  // glava
  s += `<circle cx="${r2(J.head[0])}" cy="${r2(J.head[1])}" r="${G.headR}"/>`;
  let body = `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${s}</g>${extra}`;
  // kruna: oslonjena na desnu stranu temena, nakrivo udesno 16° (2.6), siroka ~0,85 glave
  if (crown && p.crown > 0.01) {
    const tilt = p.head + p.lean;
    const base = rot([J.head[0] + 17, J.head[1] - 42], J.head, tilt);
    const r = p.crownFree ? (p.crownRot ?? 16) : 16 + tilt;
    body += `<g opacity="${r2(clamp01(p.crown))}">${crownPlaced({ ax: r2(base[0] + p.crownDx), ay: r2(base[1] + p.crownDy), rot: r2(r), s: 0.84, fill: color })}</g>`;
  }
  const fy = footY();
  const tr = `translate(${r2(p.x)} ${r2(p.y)}) scale(${r2(p.k * p.flip * 1000) / 1000} ${r2(p.k * 1000) / 1000}) translate(0 ${r2(fy)}) scale(1 ${r2(p.sy * 1000) / 1000}) translate(0 ${r2(-fy)})`;
  return `<g transform="${tr}"${p.opacity < 1 ? ` opacity="${r2(p.opacity)}"` : ''}>${body}</g>`;
}

// ---------- rekviziti u istom stilu (debela zlatna linija, zaobljeno) ----------
const stroke = (w, color = C.gold) => `fill="none" stroke="${color}" stroke-width="${r2(w)}" stroke-linecap="round" stroke-linejoin="round"`;

/** Teg (bucica) centriran u (cx, cy), duzina len, ugao rot. */
export function dumbbell(cx, cy, len, { rot: a = 0, w = 14, color = C.gold } = {}) {
  const h = len * 0.42, pl = len * 0.16;
  return `<g transform="translate(${r2(cx)} ${r2(cy)}) rotate(${r2(a)})" ${stroke(w, color)}>
<path d="M${r2(-len / 2 + pl)} 0L${r2(len / 2 - pl)} 0"/>
<rect x="${r2(-len / 2)}" y="${r2(-h / 2)}" width="${r2(pl)}" height="${r2(h)}" rx="${r2(pl * 0.4)}"/>
<rect x="${r2(len / 2 - pl)}" y="${r2(-h / 2)}" width="${r2(pl)}" height="${r2(h)}" rx="${r2(pl * 0.4)}"/></g>`;
}

/** Telefon (zaobljen pravougaonik) centriran u (cx, cy). glow 0-1: ekran se upali (krem). */
export function phone(cx, cy, w, { rot: a = 0, lw = 10, glow = 0, color = C.gold } = {}) {
  const h = w * 1.75;
  return `<g transform="translate(${r2(cx)} ${r2(cy)}) rotate(${r2(a)})">${glow > 0 ? `<rect x="${r2(-w / 2 + lw)}" y="${r2(-h / 2 + lw)}" width="${r2(w - 2 * lw)}" height="${r2(h - 2 * lw)}" rx="${r2(w * 0.12)}" fill="${C.cream}" opacity="${r2(0.35 * glow)}"/>` : ''}<rect x="${r2(-w / 2)}" y="${r2(-h / 2)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(w * 0.22)}" ${stroke(lw, color)}/></g>`;
}

/** Cetkica za zube: drska od (x0,y0) pod uglom, glava sa cekinjama. */
export function toothbrush(x, y, len, { rot: a = 0, w = 9, color = C.gold } = {}) {
  return `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(a)})" ${stroke(w, color)}><path d="M0 0L0 ${r2(-len)}"/><path d="M${r2(-w * 0.2)} ${r2(-len)}L${r2(w * 1.8)} ${r2(-len)}" stroke-width="${r2(w * 1.6)}"/></g>`;
}

/** Plamen (motivacija), visina h, podrhtavanje po t. */
export function flame(cx, by, h, t, { color = C.gold, px = 12 } = {}) {
  if (h < 4) return '';
  const f = 1 + Math.sin(t * 11) * 0.04 + Math.sin(t * 17.3) * 0.03;   // treperenje plamena (ne krune)
  return `<g transform="translate(${r2(cx)} ${r2(by)}) scale(1 ${r2(f)}) translate(${r2(-cx)} ${r2(-by)})">${iconC('flame', cx, by - h / 2, h, { color, px })}</g>`;
}

/** Linijska ikonica (Lucide/Tabler) centrirana u (cx, cy), velicina size, debljina linije u px. */
export function iconC(name, cx, cy, size, { color = C.gold, px = 7, opacity = 1, scale = 1 } = {}) {
  const sz = size * scale;
  if (sz <= 0.5) return '';
  return `<g transform="translate(${r2(cx - sz / 2)} ${r2(cy - sz / 2)}) scale(${r2((sz / 24) * 1000) / 1000})" fill="none" stroke="${color}" stroke-width="${r2((px * 24) / size)}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${r2(opacity)}"` : ''}>${iconInner(name)}</g>`;
}

/** Uspravna kruna iznad predmeta (2.6: 0°), centrirana, sirina w. */
export function crownUp(cx, cy, w, { color = C.gold, opacity = 1 } = {}) {
  if (opacity <= 0) return '';
  return `<g opacity="${r2(opacity)}">${crownCentered({ cx: r2(cx), cy: r2(cy), w: r2(w), fill: color })}</g>`;
}

/** Ciklus hoda: poza za fazu ph (0-1 je jedan korak levom i desnom). amp: 0-1. */
export function walkPose(ph, amp = 1) {
  // frontalni lik: hod kao mars (noga se odize i blago otvori), telo poskakuje, ruke se njisu suprotno
  const s = Math.sin(ph * Math.PI * 2);
  const l = Math.max(0, s), r = Math.max(0, -s);
  return {
    legL: [-3 - 10 * l * amp, 34 * l * amp], legR: [3 + 10 * r * amp, -34 * r * amp],
    armL: [-6 + 18 * s * amp, 8 * amp], armR: [6 + 18 * s * amp, -8 * amp],
    sy: 1 - 0.03 * Math.abs(s) * amp, lean: 2 * s * amp, head: -3 * s * amp,
  };
}

/**
 * Inverzna kinematika ruke (dve kosti): vraca [a, e] tako da saka stigne do tacke target (lokalno, bez nagiba tela).
 * side 'R' | 'L'; bend +1 / -1 bira stranu na koju ide lakat.
 */
export function armIK(side, target, bend = 1) {
  const S = [side === 'R' ? G.shX : -G.shX, G.shY];
  const dx = target[0] - S[0], dy = target[1] - S[1];
  const u = G.upper, f = G.fore;
  const d = Math.max(Math.abs(u - f) + 1, Math.min(u + f - 0.01, Math.hypot(dx, dy)));
  const base = (Math.atan2(dx, dy) * 180) / Math.PI;
  const al = (Math.acos((u * u + d * d - f * f) / (2 * u * d)) * 180) / Math.PI;
  const be = (Math.acos((u * u + f * f - d * d) / (2 * u * f)) * 180) / Math.PI;
  return [base + bend * al, -bend * (180 - be)];
}

/** Mehurici (pena) koji izlaze iz tacke (x, y) i blede; deterministicki po t. */
export function bubbles(x, y, t, { k = 1, n = 9, color = '#FFFFFF', spread = 1 } = {}) {
  // pena oko usta: mehurici iskoce sa strane cetkice, odlete malo u stranu i blago nagore, pa puknu
  let s = '';
  for (let i = 0; i < n; i++) {
    const life = 0.55 + (i % 3) * 0.18, ph = ((t + i * 0.29) % life) / life;
    const seed = Math.sin(i * 12.9898) * 43758.5453, rnd = seed - Math.floor(seed);
    const side = i % 2 ? 1 : -1;
    const bx = x + side * (6 + (10 + rnd * 22) * ph) * k * spread, by = y + (rnd - 0.5) * 8 * k - ph * (4 + rnd * 14) * k;
    const r = (2.5 + rnd * 4.5) * k * (0.7 + ph * 0.5);
    const op = Math.min(1, ph * 6) * (1 - ph * ph);
    if (op > 0.02) s += `<circle cx="${r2(bx)}" cy="${r2(by)}" r="${r2(r)}" fill="${color}" fill-opacity="0.25" stroke="${color}" stroke-width="${r2(2 * k)}" opacity="${r2(op)}"/>`;
  }
  return s;
}
