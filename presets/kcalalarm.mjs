// Komicni alarm za kalorije: ceo ekran gori (plamenovi, zar), traka upozorenja gore i dole, rotaciono crveno svetlo,
// levo veliki „~1000 KCAL“ (udar), desno tabela nutritivnih vrednosti (red sa kcal zaokruzen), zabrinut smajli,
// ispod fusnota sa racunicom. Boje vatre i trake upozorenja su izuzetak od palete (strip, predmet iz stvarnosti),
// kao narandzasta u „juice“. Pokriva ceo kadar, pa je ispod cist snimak.
import { C } from '../lib/brand.mjs';
import { wrap } from '../lib/render.mjs';
import { textEl, textWidth, capHeight, fitText, r2, clamp01, easeIn, easeInOut, easeOutSmooth, easeOutBack, blurFilter } from '../lib/motion.mjs';

const FIRE = { deep: '#2A0805', red: '#9E1F10', orange: '#E2521B', amber: '#F7A81F', yellow: '#FFD65A' };
const HAZ = { y: '#F2C230', k: '#151515' };
const ALARM = '#FF3B2F', SMILE = '#FFD34D', SMILE_D = '#8A5A12', DROP = '#8CCBF2';
const BLACK = '#000000';

// glatki „sum“ za plamen: zbir sinusa (deterministicki po x, t)
const nz = (x, t, s) => Math.sin(x * 0.011 + t * 3.1 + s) * 0.5 + Math.sin(x * 0.027 - t * 4.3 + s * 2.1) * 0.3 + Math.sin(x * 0.061 + t * 7.7 + s * 3.7) * 0.2;

function flames(t, { base, amp, color, seed, op = 1 }) {
  let d = `M-20 1940 L-20 ${r2(base)}`;
  for (let x = -20; x <= 1100; x += 18) {
    const tongue = Math.pow(Math.abs(Math.sin(x * 0.019 + seed + t * 1.3 + nz(x, t, seed) * 0.8)), 3);
    const y = base - amp * (0.35 + 0.35 * nz(x, t * 1.4, seed) + 0.7 * tongue);
    d += ` L${x} ${r2(y)}`;
  }
  return `<path d="${d} L1100 1940 Z" fill="${color}" opacity="${op}"/>`;
}

function hazardBand(y, h, t, id, dir = 1) {
  const P = 64, off = ((t * 90 * dir) % P + P) % P;
  let s = `<clipPath id="${id}"><rect x="-10" y="${y}" width="1100" height="${h}"/></clipPath><g clip-path="url(#${id})"><rect x="-10" y="${y}" width="1100" height="${h}" fill="${HAZ.y}"/>`;
  for (let x = -2 * P - h; x < 1160; x += P) s += `<path d="M${r2(x + off)} ${y + h} L${r2(x + off + h)} ${y} L${r2(x + off + h + P / 2)} ${y} L${r2(x + off + P / 2)} ${y + h} Z" fill="${HAZ.k}"/>`;
  return s + `</g><rect x="-10" y="${y}" width="1100" height="${h}" fill="none" stroke="${HAZ.k}" stroke-width="6"/>`;
}

function beacon(cx, cy, t, k) {
  // rotaciono svetlo: kupola + dva snopa koja se okrecu
  if (k <= 0.01) return '';
  const a = t * 420;
  let s = `<g transform="translate(${cx} ${cy}) scale(${r2(k)})">`;
  for (const ph of [0, 180]) {
    const ang = ((a + ph) % 360) * Math.PI / 180, vis = Math.max(0, Math.cos(ang));
    const sx = Math.sin(ang);
    s += `<path d="M0 -10 L${r2(sx * 520 - 90)} ${r2(-60 - vis * 40)} L${r2(sx * 520 + 90)} ${r2(40 + vis * 40)} Z" fill="${ALARM}" opacity="${r2(0.1 + 0.28 * vis)}"/>`;
  }
  s += `<rect x="-86" y="34" width="172" height="34" rx="8" fill="#2B2B2B" stroke="${BLACK}" stroke-width="5"/>`;
  s += `<path d="M-66 36 L-66 -6 A66 66 0 0 1 66 -6 L66 36 Z" fill="${ALARM}" stroke="${BLACK}" stroke-width="6"/>`;
  s += `<path d="M-40 -2 A40 40 0 0 1 -6 -40" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.6"/>`;
  const flash = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2.6);
  s += `<circle cx="0" cy="0" r="${r2(80 + 40 * flash)}" fill="${ALARM}" opacity="${r2(0.18 * flash)}"/>`;
  return s + '</g>';
}

function smiley(cx, cy, r, t, k) {
  if (k <= 0.01) return '';
  const tr = 2.2 * Math.sin(t * 2 * Math.PI * 9);                 // drhti
  const dropT = ((t * 0.9) % 1), dy = r * 0.2 + dropT * r * 0.5;
  let s = `<g transform="translate(${r2(cx + tr)} ${r2(cy)}) scale(${r2(k)})">`;
  s += `<circle cx="0" cy="0" r="${r}" fill="${SMILE}" stroke="${BLACK}" stroke-width="${r2(r * 0.07)}"/>`;
  // zabrinute obrve (unutrasnji krajevi gore)
  s += `<g fill="none" stroke="${SMILE_D}" stroke-width="${r2(r * 0.08)}" stroke-linecap="round">`;
  s += `<path d="M${r2(-r * 0.58)} ${r2(-r * 0.3)} Q${r2(-r * 0.4)} ${r2(-r * 0.36)} ${r2(-r * 0.16)} ${r2(-r * 0.5)}"/>`;
  s += `<path d="M${r2(r * 0.58)} ${r2(-r * 0.3)} Q${r2(r * 0.4)} ${r2(-r * 0.36)} ${r2(r * 0.16)} ${r2(-r * 0.5)}"/>`;
  // talasasta usta
  s += `<path d="M${r2(-r * 0.42)} ${r2(r * 0.5)} Q${r2(-r * 0.28)} ${r2(r * 0.34)} ${r2(-r * 0.14)} ${r2(r * 0.48)} Q${r2(0)} ${r2(r * 0.6)} ${r2(r * 0.14)} ${r2(r * 0.46)} Q${r2(r * 0.28)} ${r2(r * 0.34)} ${r2(r * 0.42)} ${r2(r * 0.48)}"/></g>`;
  // oci
  s += `<ellipse cx="${r2(-r * 0.3)}" cy="${r2(-r * 0.04)}" rx="${r2(r * 0.1)}" ry="${r2(r * 0.15)}" fill="${SMILE_D}"/><ellipse cx="${r2(r * 0.3)}" cy="${r2(-r * 0.04)}" rx="${r2(r * 0.1)}" ry="${r2(r * 0.15)}" fill="${SMILE_D}"/>`;
  // kap znoja klizi niz celo
  const dx = r * 0.62;
  s += `<path d="M${r2(dx)} ${r2(-r * 0.2 + dy - r * 0.2)} Q${r2(dx + r * 0.14)} ${r2(dy)} ${r2(dx)} ${r2(dy + r * 0.08)} Q${r2(dx - r * 0.14)} ${r2(dy)} ${r2(dx)} ${r2(-r * 0.2 + dy - r * 0.2)} Z" fill="${DROP}" stroke="${BLACK}" stroke-width="${r2(r * 0.035)}" opacity="${r2(1 - dropT * 0.6)}"/>`;
  return s + '</g>';
}

export default {
  name: 'kcalalarm',
  kind: 'overlay',
  doc: 'Komicni alarm za kalorije preko celog ekrana: vatra, trake upozorenja, rotaciono svetlo; levo veliki broj (~1000 KCAL), desno tabela nutritivnih vrednosti (red sa kcal zaokruzen), zabrinut smajli, fusnota. beats: [tabela, udar broja, fusnota].',
  params: {
    big: 'veliki broj levo (podrazumevano „~1000“)', unit: 'jedinica ispod (podrazumevano „KCAL“)',
    title: 'naslov tabele (podrazumevano „NUTRITIVNA VREDNOST“)', per: 'oznaka kolone (podrazumevano „na 100 g“)',
    rows: '[[naziv, vrednost, uvuceno?, istaknuto?], ...] redovi tabele (obavezno)',
    note: 'fusnota, prvi red (npr. „*Celo pakovanje (210 g) ima ~1000 kcal“)', note2: 'fusnota, drugi red (manji, npr. racunica)', dur: 's',
  },
  defaults: { big: '~1000', unit: 'KCAL', title: 'NUTRITIVNA VREDNOST', per: 'na 100 g', dur: 3.6, pos: 'center', allowFace: true },
  build(fx) {
    const rows = fx.rows || [];
    const id = 'ka';
    // levo: veliki broj
    const bigS = fitText(String(fx.big), { kind: 'heavy', maxW: 440, maxSize: 190, minSize: 100, maxLines: 1 }).size;
    const bigCap = capHeight('heavy', bigS), unitS = Math.round(bigS * 0.72), unitCap = capHeight('heavy', unitS);
    const LX = 296, bigBase = 640 + bigCap, unitBase = bigBase + 34 + unitCap;
    // desno: tabela
    const TX = 556, TW = 392, TY = 548, rowH = 50, fs = 29, fcap = capHeight('body', fs);
    let titS = 32; while (titS > 20 && textWidth(String(fx.title), titS, { kind: 'heavy' }) > TW - 44) titS -= 1;
    const headH = 96, TH = headH + rows.length * rowH + 24;
    // fusnota
    const nS = 42, n2S = 32;
    const nLines = fx.note ? wrap(fx.note, nS, 820, { kind: 'body', weight: 500 }) : [];
    const n2Lines = fx.note2 ? wrap(fx.note2, n2S, 820, { kind: 'body', weight: 400 }) : [];
    const NY = 1236, NH = 40 + nLines.length * nS * 1.25 + n2Lines.length * n2S * 1.3 + (n2Lines.length ? 8 : 0);
    const hiIdx = rows.findIndex((r) => r[3]);
    return {
      posY: 960,
      boxes: [
        { label: 'pozadina', x: 0, y: 0, w: 1080, h: 1920 },
        { label: 'broj', text: true, x: LX - 220, y: 620, w: 440, h: unitBase - 620 + 20 },
        { label: 'tabela', text: true, x: TX, y: TY, w: TW, h: TH },
        ...(nLines.length ? [{ label: 'fusnota', text: true, x: 80, y: NY, w: 860, h: NH }] : []),
      ],
      texts: [{ role: 'keyword', text: `${fx.big} ${fx.unit}` }, ...(fx.note ? [{ role: 'label', text: fx.note }] : [])],
      frame(t, dur) {
        const b = fx._beats || [];
        const b0 = b[0] ?? 0.15, b1 = b[1] ?? 1.4, b2 = b[2] ?? 2.1;
        const kIn = easeOutSmooth(clamp01(t / 0.3));
        const kOut = easeIn(clamp01((t - (dur - 0.26)) / 0.26));
        const a = clamp01(t / 0.1) * (1 - kOut);
        if (a <= 0) return '';
        // udar broja trese ceo sadrzaj
        const ds = t - b1, sh = ds > 0 ? Math.exp(-ds * 9) * 14 : 0;
        const shx = sh * Math.sin(ds * 2 * Math.PI * 13), shy = sh * 0.7 * Math.cos(ds * 2 * Math.PI * 11);
        const fl = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2.6);
        let o = `<defs><radialGradient id="${id}bg" cx="540" cy="1250" r="1250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${FIRE.red}"/><stop offset="0.55" stop-color="#5A0F08"/><stop offset="1" stop-color="${FIRE.deep}"/></radialGradient>`
          + `<filter id="${id}fb" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="5"/></filter>`
          + `<filter id="${id}sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity="0.5"/></filter>`
          + `<radialGradient id="${id}vg" cx="540" cy="960" r="1150" gradientUnits="userSpaceOnUse"><stop offset="0.55" stop-color="${ALARM}" stop-opacity="0"/><stop offset="1" stop-color="${ALARM}" stop-opacity="1"/></radialGradient></defs>`;
        o += `<g opacity="${r2(a)}" transform="translate(540 960) scale(${r2((1.08 - 0.08 * kIn + 0.04 * kOut) * 1000) / 1000}) translate(-540 -960)">`;
        // pozadina: zar + plamenovi (tri sloja) + iskre
        o += `<rect x="-40" y="-40" width="1160" height="2000" fill="url(#${id}bg)"/>`;
        const rise = easeOutSmooth(clamp01(t / 0.6));
        o += `<g filter="url(#${id}fb)">`;
        o += flames(t, { base: 1960 - 1250 * rise, amp: 260, color: FIRE.red, seed: 1, op: 0.9 });
        o += flames(t * 1.15, { base: 1960 - 900 * rise, amp: 230, color: FIRE.orange, seed: 4 });
        o += flames(t * 1.3, { base: 1960 - 560 * rise, amp: 190, color: FIRE.amber, seed: 7 });
        o += flames(t * 1.5, { base: 1960 - 260 * rise, amp: 140, color: FIRE.yellow, seed: 11 });
        o += '</g>';
        for (let i = 0; i < 26; i++) {
          const life = 1.4 + (i % 5) * 0.25, ph = ((t + i * 0.37) % life) / life;
          const x = (i * 97.3) % 1080 + 30 * Math.sin(t * 2 + i), y = 1900 - ph * 1500;
          o += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(3 + (i % 3) * 2)}" fill="${FIRE.yellow}" opacity="${r2(Math.sin(Math.PI * ph) * 0.85)}"/>`;
        }
        // tamni sloj iza sadrzaja (citljivost) + crveni bljesak alarma na ivicama
        o += `<rect x="-40" y="-40" width="1160" height="2000" fill="#000" opacity="0.28"/>`;
        o += `<rect x="-40" y="-40" width="1160" height="2000" fill="url(#${id}vg)" opacity="${r2(0.18 + 0.32 * fl)}"/>`;
        // trake upozorenja (pojave se i kliznu na mesto)
        const kb = easeOutSmooth(clamp01((t - 0.05) / 0.4));
        if (kb > 0.01) {
          o += `<g opacity="${r2(kb)}" transform="translate(0 ${r2((1 - kb) * -40)})">${hazardBand(178, 62, t, id + 'h1', 1)}</g>`;
          o += `<g opacity="${r2(kb)}" transform="translate(0 ${r2((1 - kb) * 40)})">${hazardBand(1468, 62, t, id + 'h2', -1)}</g>`;
        }
        o += `<g transform="translate(${r2(shx)} ${r2(shy)})">`;
        // rotaciono svetlo
        o += beacon(540, 400, t, easeOutBack(clamp01((t - 0.1) / 0.4), 1.8));
        // tabela (ulazi zdesna na b0)
        const kt = easeOutBack(clamp01((t - b0) / 0.45), 1.2);
        if (kt > 0) {
          o += `<g transform="translate(${r2((1 - kt) * 520)} 0) rotate(${r2(2.5 * (1 - kt) + 1.5)} ${TX + TW / 2} ${TY + TH / 2})">`;
          o += `<rect x="${TX}" y="${TY}" width="${TW}" height="${TH}" rx="14" fill="#FFFFFF" stroke="${BLACK}" stroke-width="6" filter="url(#${id}sh)"/>`;
          o += textEl(fx.title, { x: TX + 22, y: TY + 22 + capHeight('heavy', titS), size: titS, kind: 'heavy', fill: BLACK, anchor: 'start' });
          o += textEl(fx.per, { x: TX + TW - 22, y: TY + 70 + fcap * 0.5, size: 27, kind: 'body', weight: 500, fill: '#333', anchor: 'end' });
          o += `<rect x="${TX + 14}" y="${TY + headH - 6}" width="${TW - 28}" height="8" fill="${BLACK}"/>`;
          rows.forEach((r, i) => {
            const ry = TY + headH + 12 + i * rowH, by = ry + rowH / 2 + fcap / 2;
            const kr = easeOutSmooth(clamp01((t - b0 - 0.25 - i * 0.05) / 0.25));
            if (i > 0) o += `<rect x="${TX + 14}" y="${ry}" width="${TW - 28}" height="2" fill="#999" opacity="${r2(kr)}"/>`;
            const hi = !!r[3];
            o += `<g opacity="${r2(kr)}">`;
            o += textEl(r[0], { x: TX + 22 + (r[2] ? 26 : 0), y: by, size: hi ? fs + 3 : r[2] ? fs - 3 : fs, kind: hi ? 'heavy' : 'body', weight: r[2] ? 400 : 500, fill: hi ? '#C21E12' : '#111', anchor: 'start' });
            o += textEl(r[1], { x: TX + TW - 22, y: by, size: hi ? fs + 3 : r[2] ? fs - 3 : fs, kind: hi ? 'heavy' : 'body', weight: 500, fill: hi ? '#C21E12' : '#111', anchor: 'end' });
            o += '</g>';
          });
          // red sa kcal: crveni rucni krug se iscrta na udar broja
          if (hiIdx >= 0) {
            const kc = easeInOut(clamp01((t - b1 - 0.12) / 0.4));
            if (kc > 0) {
              const cyy = TY + headH + 12 + hiIdx * rowH + rowH / 2, rx = TW / 2 + 6, ry = rowH * 0.74, cxx = TX + TW / 2;
              const L = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))) * 1.1;
              // rucni krug: elipsa u dva luka, kraj malo prebaci preko pocetka
              const d = `M${r2(cxx - rx * 0.15)} ${r2(cyy - ry * 1.04)} A${r2(rx)} ${r2(ry)} -2 1 1 ${r2(cxx + rx * 0.1)} ${r2(cyy + ry)} A${r2(rx * 1.02)} ${r2(ry * 1.05)} -2 1 1 ${r2(cxx + rx * 0.35)} ${r2(cyy - ry * 1.12)}`;
              o += `<path d="${d}" fill="none" stroke="${ALARM}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${r2(L)} ${r2(L)}" stroke-dashoffset="${r2(L * (1 - kc))}"/>`;
            }
          }
          o += '</g>';
        }
        // veliki broj levo: udar sa 2,4 -> 1 (back), nagib, zamucenje u pokretu
        if (t >= b1 - 0.02) {
          const kn = clamp01((t - b1) / 0.4), knp = clamp01((t - 1 / 30 - b1) / 0.4);
          const sc = 2.4 - 1.4 * easeOutBack(kn, 1.8), scp = 2.4 - 1.4 * easeOutBack(knp, 1.8);
          const pulse = 1 + 0.035 * Math.max(0, Math.sin((t - b1) * 2 * Math.PI * 2.6)) * clamp01((t - b1 - 0.4) / 0.2);
          const bf = blurFilter(id + 'nb', Math.min(10, Math.abs(sc - scp) * 26));
          const cy = (bigBase - bigCap + unitBase) / 2;
          o += `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(Math.min(1, kn * 4))}"${bf.attr} transform="translate(${LX} ${r2(cy)}) rotate(${r2(-7 + 3 * easeOutSmooth(kn))}) scale(${r2(sc * pulse * 1000) / 1000}) translate(${-LX} ${r2(-cy)})">`;
          o += textEl(fx.big, { x: LX, y: bigBase, size: bigS, kind: 'heavy', fill: SMILE, stroke: BLACK, strokeW: 14 });
          o += textEl(fx.unit, { x: LX, y: unitBase, size: unitS, kind: 'heavy', fill: C.white, stroke: BLACK, strokeW: 12 });
          o += '</g>';
        }
        // zabrinut smajli
        o += smiley(LX, 1080, 92, t, easeOutBack(clamp01((t - b1 - 0.3) / 0.4), 2));
        // fusnota
        if (nLines.length && t >= b2) {
          const kf = easeOutSmooth(clamp01((t - b2) / 0.35));
          o += `<g opacity="${r2(kf)}" transform="translate(0 ${r2((1 - kf) * 30)})">`;
          o += `<rect x="80" y="${NY}" width="860" height="${r2(NH)}" rx="22" fill="${BLACK}" opacity="0.72"/>`;
          let y = NY + 20;
          nLines.forEach((ln) => { y += nS * 1.25; o += textEl(ln, { x: 510, y: y - nS * 0.3, size: nS, kind: 'body', weight: 500, fill: C.white }); });
          if (n2Lines.length) y += 8;
          n2Lines.forEach((ln) => { y += n2S * 1.3; o += textEl(ln, { x: 510, y: y - n2S * 0.35, size: n2S, kind: 'body', weight: 400, fill: C['gold-light'] }); });
          o += '</g>';
        }
        o += '</g>';
        // bljesak na ulazu
        if (t < 0.18) o += `<rect width="1080" height="1920" fill="#fff" opacity="${r2(0.55 * (1 - t / 0.18))}"/>`;
        return o + '</g>';
      },
    };
  },
};
