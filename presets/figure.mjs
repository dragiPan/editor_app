// Animirane scene sa likom „Klijenti“ (zlatni piktogram sa krunom, IG highlight). Navy panel koji se otvara od centra,
// lik i rekviziti u istom stilu (debela zlatna linija, zaobljeno). Scene prate govor preko "beats" (sidra na reci).
import { C } from '../lib/brand.mjs';
import { textEl, textWidth, capHeight, r2, clamp01, easeIn, easeOutSmooth, easeOutBack, easeSine, fmtSr, blurFilter } from '../lib/motion.mjs';
import { readFileSync } from 'node:fs';
import { drawFigure, POSE, poseAt, walkPose, handPos, headPos, joints, dumbbell, phone, toothbrush, flame, iconC, crownUp, FIG_H, armIK, bubbles } from '../lib/figure.mjs';
import { crownPlaced } from '../lib/brand.mjs';

const SCENES = {
  overload: { h: 300, w: 700, center: true, titleDx: 84, doc: 'stvari stizu jedna po jedna (items: [{icon,label}], beats 0-2), na beat 3 padnu, lik klone i kruna mu spadne' },
  spin: { h: 300, doc: 'lik skoci i okrene se za 180°, broj 0 -> 180° (beat 0 = pocetak okreta)' },
  feelings: { h: 320, w: 560, center: true, titleDx: 120, doc: 'plamen motivacije: beat 0 dodje (plamen raste, lik se raduje), beat 1 prodje (plamen nestane, lik klone)' },
  brush: { h: 300, w: 580, center: true, titleDx: 130, doc: 'lik pere zube bez razmisljanja; beat 0 sunce „Ujutru“, beat 1 mesec „Uvece“, beat 2 „Rutina“ (kvacica)' },
  stairs: { h: 740, doc: 'lik se penje stepenicama (items: tekst na stepenicama, beats = skokovi), kruna lebdi na vrhu i sleti mu na glavu (crownBeat)' },
  walk: { h: 300, doc: 'lik hoda, brojac koraka: beat 0 = prvi broj (from -> to), beat 1 = sledeci (to2), cip „+razlika“' },
  lift: { h: 300, doc: 'lik dize teg iznad glave, kalendar „1×“ + oznaka (beat 0)' },
  coach: { h: 300, doc: 'trener (sa krunom) i klijent: beat 0 pozdrav pesnicama (fist bump), beat 1 sijalica (naucis sta je bitno)' },
  fight: { h: 380, w: 816, doc: 'lik se nervira i bije predmet koji lebdi (src: slika, npr. pakovanje): beat 0 predmet uleti, beat 1 lik se iznervira (obrve, para, znak besa), beats 2+ udarci (poslednji najjaci)' },
  phone: { h: 320, doc: 'lik kuca na telefonu, svaki unos leti u grafikon (beat 0 pocetak unosa), beat 1 naslov „Crno na belo“, beat 2 kruna na vrhu linije' },
};

const LBL = 28;
const label = (s, x, y, op = 1) => textEl(String(s).toUpperCase(), { x, y: y + capHeight('body', LBL), size: LBL, kind: 'body', fill: C['gold-light'], anchor: 'start', letterSpacing: 0.08, opacity: r2(op) });
const labelC = (s, cx, y, op = 1) => textEl(String(s).toUpperCase(), { x: cx, y: y + capHeight('body', LBL), size: LBL, kind: 'body', fill: C['gold-light'], anchor: 'middle', letterSpacing: 0.08, opacity: r2(op) });
const B = (fx, i, d) => (fx._beats && fx._beats[i] != null ? fx._beats[i] : d);
const pop = (t, t0, d = 0.38) => (t < t0 ? 0 : easeOutBack((t - t0) / d, 1.6));
const fade = (t, t0, d = 0.25) => clamp01((t - t0) / d);
const grav = (dt) => (dt <= 0 ? 0 : 0.5 * 2600 * dt * dt);

export default {
  name: 'figure',
  kind: 'overlay',
  doc: 'Animirana scena sa likom iz highlighta „Klijenti“ (zlatni piktogram sa krunom) na navy panelu. scene: ' + Object.keys(SCENES).join(', ') + '.',
  params: {
    scene: Object.entries(SCENES).map(([k, v]) => `${k} (${v.doc})`).join(' | ') + ' (obavezno)',
    beats: 'niz sidara [{ quote }, ...] za trenutke u sceni (vidi scene)', title: 'oznaka gore levo (opciono)',
    items: 'overload: [{icon,label}]; stairs: [{text}]', from: 'walk: pocetni broj', to: 'walk: prvi broj', to2: 'walk: drugi broj', unit: 'walk: jedinica',
    sub: 'lift: oznaka ispod „1×“', src: 'fight: slika predmeta koji lebdi (npr. pakovanje keksa)', objW: 'fight: sirina predmeta u px (podrazumevano 360)', crownBeat: 'stairs: indeks beata kad kruna sleti (podrazumevano poslednji)',
    pos: 'auto | center | broj (y centra)', allowFace: 'true = preko lica (stairs je cutaway)', dur: 's',
  },
  defaults: { pos: 'auto', dur: 4, scale: 1 },
  autoOrder: ['ispod lica', 'iznad glave', 'iznad titlova'],
  shrink: (fx) => (fx.scale > 0.64 ? { ...fx, scale: +(fx.scale - 0.04).toFixed(2) } : null),
  build(fx, ctx) {
    const sc = SCENES[fx.scene];
    if (!sc) throw new Error(`figure: nepoznata scena "${fx.scene}" (${Object.keys(SCENES).join(', ')})`);
    const k = fx.scale || 1;
    const w = sc.w ? Math.round(sc.w * k) : 816, h = Math.round(sc.h * k), x = 540 - w / 2;
    const cy = typeof fx.pos === 'number' ? fx.pos : fx.pos === 'center' ? 960 : 1230;
    const y = cy - h / 2;
    const id = 'fg' + fx.scene + Math.round(cy);
    const G = { x, y, w, h, k, cx: x + w / 2, cy, id, center: !!sc.center, titleDx: sc.titleDx || 0 };
    if (fx.src && ctx?.resolveSrc) {
      const file = ctx.resolveSrc(fx.src);
      const prep = ctx.prepareImage(file, { crop: Array.isArray(fx.crop) ? fx.crop : null, box: [900, 900] });
      G.img = { uri: `data:image/jpeg;base64,${readFileSync(prep.file).toString('base64')}`, ratio: prep.h / prep.w };
    }
    const texts = [...(fx.title ? [{ role: 'label', text: fx.title }] : []), ...((fx.items || []).filter((i) => i.label || i.text).map((i) => ({ role: 'item', text: i.label || i.text })))];
    return {
      posY: cy,
      boxes: [{ label: 'scena', text: true, x, y, w, h }],
      texts,
      frame(t, dur) {
        const kIn = easeOutSmooth(t / 0.5), kOut = easeIn(clamp01((t - (dur - 0.32)) / 0.32));
        const wf = 0.18 + 0.82 * kIn, hf = 0.55 + 0.45 * easeOutSmooth(t / 0.42);
        const pw = w * wf, ph = h * hf, px = G.cx - pw / 2, py = cy - ph / 2;
        const a = Math.min(1, t / 0.12) * (1 - kOut);
        if (a <= 0) return '';
        const ca = clamp01((t - 0.16) / 0.3) * (1 - kOut);
        const rx = Math.min(36, ph / 2);
        const shadow = `<filter id="${id}sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#000" flood-opacity="0.32"/></filter>`;
        let s = `<defs>${shadow}<clipPath id="${id}cp"><rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}"/></clipPath></defs>`;
        s += `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(rx)}" fill="${C.navy}" opacity="0.86" filter="url(#${id}sh)"/>`;
        if (ca > 0) {
          let inner = SCENE_FN[fx.scene](t, dur, fx, G);
          if (fx.title && G.center) inner += labelC(fx.title, G.cx + G.titleDx * k, y + 30 * k, clamp01((t - 0.3) / 0.3));
          else if (fx.title && !(fx.scene === 'phone' && t > (B(fx, 1, dur * 0.55)))) inner += label(fx.title, fx.scene === 'stairs' ? x + 40 : x + (fx.scene === 'coach' ? 40 : 330) * k, y + 34 * k, clamp01((t - 0.3) / 0.3) * (fx.scene === 'phone' ? 1 - clamp01((t - B(fx, 1, dur * 0.55) + 0.25) / 0.25) : 1));
          s += `<g clip-path="url(#${id}cp)" opacity="${r2(ca)}">${inner}</g>`;
        }
        const bf = blurFilter(id + 'b', kOut * 8, kOut * 8);
        const sc2 = 1 - 0.04 * kOut;
        return `${bf.def ? `<defs>${bf.def}</defs>` : ''}<g opacity="${r2(a)}"${bf.attr} transform="translate(${G.cx} ${cy}) scale(${r2(sc2 * 1000) / 1000}) translate(${-G.cx} ${-cy})">${s}</g>`;
      },
    };
  },
};

// ---------------------------------------------------------------- scene
const idle = (t, amp = 1) => ({ sy: 1 + 0.008 * Math.sin(t * 3.1) * amp, head: 1.5 * Math.sin(t * 1.7) * amp });
const ground = (G, fk) => G.y + G.h - 30 * G.k - 154 * fk;   // y kukova tako da stopala stoje pri dnu panela
const enter = (t, t0 = 0.15) => ({ k: easeOutBack((t - t0) / 0.45, 1.3), op: clamp01((t - t0) / 0.15) });

const SCENE_FN = {
  overload(t, dur, fx, G) {
    const fk = 0.5 * G.k, items = fx.items || [{ icon: 'dumbbell', label: 'Program' }, { icon: 'utensils', label: 'Ishrana' }, { icon: 'user-check', label: 'Trener' }];
    const tb = items.map((_, i) => B(fx, i, 0.5 + i * 0.7));
    const tf = B(fx, items.length, dur - 1.4);
    const e = enter(t);
    const groupW = 90 * fk + 175 * G.k + 2 * 150 * G.k + 52 * G.k;
    const fx0 = G.cx - groupW / 2 + 90 * fk;
    // poza: stoji, pokazuje ka stvari koja stize, pa klone
    const kf = [{ t: 0, ...POSE, armR: [6, 0] }];
    tb.forEach((tt) => { kf.push({ t: tt - 0.05, armR: [6, 0], head: 0 }, { t: tt + 0.18, armR: [72, 18], head: 6 }, { t: tt + 0.6, armR: [10, 0], head: 2 }); });
    kf.push({ t: tf + 0.05, lean: 0, head: 0, headDy: 0, armL: [-4, 0], armR: [4, 0], sy: 1 }, { t: tf + 0.55, lean: 7, head: 20, headDy: 10, armL: [3, 0], armR: [-3, 0], legL: [-1, 6], legR: [1, -6], sy: 0.965 });
    let p = { ...poseAt(kf.sort((a, b) => a.t - b.t), t), x: fx0, y: ground(G, fk), k: fk * e.k, opacity: e.op };
    const id0 = idle(t, t < tf ? 1 : 0.3); p.sy *= id0.sy; p.head += id0.head;
    // kruna spada posle pada
    const dc = t - (tf + 0.3);
    if (dc > 0) { p.crownFree = true; p.crownRot = 16 + dc * 60; p.crownDx = dc * 110; p.crownDy = grav(dc) / fk * 0.5; p.crown = 1 - clamp01((dc - 0.35) / 0.3); }
    let s = drawFigure(p);
    // stvari u redu desno
    const slot0 = fx0 + 175 * G.k, gap = 150 * G.k, cyI = G.cy + 6 * G.k, box = 104 * G.k;
    items.forEach((it, i) => {
      const k = pop(t, tb[i]);
      if (k <= 0) return;
      const fdt = t - (tf + 0.06 * i);
      let dx = 0, dy = 0, rr = 0, op = Math.min(1, k * 1.5);
      if (fdt > 0) { const w = Math.min(fdt, 0.16); rr = Math.sin(w / 0.16 * Math.PI) * (i % 2 ? 7 : -7); const g = Math.max(0, fdt - 0.16); dy = grav(g); dx = g * (i - 1) * 60; rr += g * (i % 2 ? 160 : -140); op *= 1 - clamp01((g - 0.25) / 0.25); }
      if (op <= 0.01) return;
      const cx = slot0 + i * gap + dx, cy = cyI + dy;
      s += `<g opacity="${r2(op)}" transform="translate(${r2(cx)} ${r2(cy)}) rotate(${r2(rr)}) scale(${r2(k)}) translate(${r2(-cx)} ${r2(-cy)})">`;
      s += `<rect x="${r2(cx - box / 2)}" y="${r2(cy - box / 2)}" width="${r2(box)}" height="${r2(box)}" rx="${r2(box * 0.26)}" fill="none" stroke="${C['gold-light']}" stroke-width="${r2(5 * G.k)}" opacity="0.9"/>`;
      s += iconC(it.icon, cx, cy, 54 * G.k, { px: 6 * G.k });
      s += textEl(it.label, { x: cx, y: cy + box / 2 + 44 * G.k, size: Math.round(28 * G.k), kind: 'body', fill: C.cream });
      s += '</g>';
    });
    return s;
  },

  spin(t, dur, fx, G) {
    const fk = 0.44 * G.k, t0 = B(fx, 0, 0.45), e = enter(t);
    const u = clamp01((t - t0) / 0.7);
    const jump = Math.sin(Math.PI * clamp01((t - t0 + 0.05) / 0.75)) * 34 * G.k;
    const crouch = Math.exp(-Math.pow((t - (t0 - 0.05)) / 0.09, 2)) * 0.07 + Math.exp(-Math.pow((t - (t0 + 0.78)) / 0.08, 2)) * 0.08;
    const flip = Math.cos(Math.PI * easeSine(u));
    const arms = [[-100, -25], [100, 25]];
    const kf = [{ t: 0, armL: [-4, 0], armR: [4, 0] }, { t: t0 - 0.1, armL: [-4, 0], armR: [4, 0] }, { t: t0 + 0.1, armL: arms[0], armR: arms[1] }, { t: t0 + 0.65, armL: [-100, -25], armR: [100, 25] }, { t: t0 + 0.95, armL: [-30, 10], armR: [30, -10] }];
    const fxp = G.x + 210 * G.k;
    const p = { ...poseAt(kf, t), x: fxp, y: ground(G, fk) - jump, k: fk * e.k, flip: Math.abs(flip) < 0.04 ? 0.04 * Math.sign(flip || 1) : flip, sy: 1 - crouch, opacity: e.op };
    let s = drawFigure(p, { crown: false });
    // kruna odskoci iznad glave za vreme okreta i vrati se, uvek nakrivo udesno (2.6)
    const hp = headPos({ ...p, flip: 1 });
    const hop = Math.sin(Math.PI * clamp01((t - t0) / 0.8)) * 22 * G.k;
    if (e.k > 0.02) s += crownPlaced({ ax: r2(hp[0] + 17 * fk), ay: r2(hp[1] - 42 * fk - hop), rot: 16, s: 0.84 * fk * e.k, fill: C.gold });
    // broj 0 -> 180°
    const n = Math.round(180 * easeOutSmooth((t - t0) / 0.9));
    const nk = pop(t, t0 - 0.1, 0.4);
    if (nk > 0) {
      const size = Math.round(150 * G.k), nx = G.x + 560 * G.k, ny = G.cy + capHeight('display', size) / 2;
      const nw = textWidth(String(n), size, { kind: 'display' });
      s += `<g transform="translate(${nx} ${G.cy}) scale(${r2(nk)}) translate(${-nx} ${-G.cy})">${textEl(String(n), { x: nx, y: ny, size, fill: C.cream })}<circle cx="${r2(nx + nw / 2 + 22 * G.k)}" cy="${r2(ny - capHeight('display', size) + 16 * G.k)}" r="${r2(12 * G.k)}" fill="none" stroke="${C.gold}" stroke-width="${r2(7 * G.k)}"/></g>`;
    }
    return s;
  },

  feelings(t, dur, fx, G) {
    const fk = 0.5 * G.k, tc = B(fx, 0, dur * 0.35), tg = B(fx, 1, dur * 0.7), e = enter(t);
    const kf = [
      { t: 0, ...POSE }, { t: tc - 0.1 }, { t: tc + 0.25, armL: [-155, -15], armR: [155, 15], head: -6 }, { t: tc + 0.9, armL: [-140, -30], armR: [140, 30] },
      { t: tg }, { t: tg + 0.6, armL: [2, 0], armR: [-2, 0], head: 22, headDy: 10, lean: -5, sy: 0.96, legL: [-1, 6], legR: [1, -6] },
    ];
    const fxp = G.cx - 110 * G.k;
    const bounce = t > tc && t < tg ? Math.abs(Math.sin((t - tc) * 7)) * 22 * G.k * Math.exp(-(t - tc) * 0.8) : 0;
    const p = { ...poseAt(kf, t), x: fxp, y: ground(G, fk) - bounce, k: fk * e.k, opacity: e.op };
    const id0 = idle(t); p.sy *= id0.sy;
    let s = drawFigure(p);
    // plamen: srednji -> veliki (dodje) -> nestane (prodje), dimni kruzici
    let fh = 90 * G.k;
    if (t >= tc) fh = (90 + 90 * easeOutBack((t - tc) / 0.5, 1.4)) * G.k;
    if (t >= tg) fh = 180 * G.k * (1 - easeOutSmooth((t - tg) / 0.55));
    const fxc = G.cx + 120 * G.k, fby = G.y + G.h - 46 * G.k;
    s += flame(fxc, fby, fh * Math.min(1, t / 0.4), t, { px: 13 * G.k });
    if (t > tg + 0.3) for (let i = 0; i < 3; i++) { const d = t - (tg + 0.3 + i * 0.18); if (d <= 0) continue; const op = 0.5 * (1 - clamp01(d / 0.9)); s += `<circle cx="${r2(fxc + Math.sin(d * 4 + i) * 12)}" cy="${r2(fby - 40 * G.k - d * 120 * G.k)}" r="${r2((8 + d * 18) * G.k)}" fill="none" stroke="${C.cream}" stroke-width="${r2(4 * G.k)}" opacity="${r2(op)}"/>`; }
    return s;
  },

  brush(t, dur, fx, G) {
    const fk = 0.5 * G.k, ts = B(fx, 0, 0.5), tm = B(fx, 1, dur * 0.45), tr = B(fx, 2, dur * 0.75), e = enter(t);
    // ruka drzi cetkicu ispred usta i pomera je levo-desno (pranje), glava blago prati
    const osc = Math.sin(t * Math.PI * 2 * 3.2);
    const fxp = G.cx - 120 * G.k;
    const mouth = [0, -196];                                   // lokalno: donji deo glave (prsten)
    const hand = [mouth[0] + 34 + osc * 16, mouth[1] + 8];
    const p = { ...POSE, x: fxp, y: ground(G, fk), k: fk * e.k, opacity: e.op, armR: armIK('R', hand, 1), armL: [-6, 0], head: osc * 1.2 };
    const id0 = idle(t, 0.5); p.sy *= id0.sy;
    let s = drawFigure(p);
    // cetkica: prava bela sipka preko usta (od sake ka sredini lica)
    const hw = handPos(p, 'R');
    const len = 74 * fk, th = 13 * fk;
    s += `<rect x="${r2(hw[0] - len)}" y="${r2(hw[1] - th / 2)}" width="${r2(len + 8 * fk)}" height="${r2(th)}" rx="${r2(th / 2)}" fill="${C.white}"/>`;
    // pena: mehurici izlaze iz usta
    const mw = [hw[0] - len * 0.55, hw[1]];
    s += bubbles(mw[0], mw[1], t, { k: G.k * 0.9, n: 12, color: C.white, spread: 1.1 });
    // sunce -> mesec -> rutina (smenjuju se na istom mestu)
    const ix = G.cx + 130 * G.k, iy = G.cy - 6 * G.k, sz = 104 * G.k;
    const slot = (name, lbl, t0, t1) => {
      const kin = pop(t, t0, 0.4), kout = t1 != null ? easeIn(clamp01((t - t1) / 0.22)) : 0;
      if (kin <= 0 || kout >= 1) return '';
      const yy = iy + kout * -40 * G.k, op = (1 - kout);
      return `<g opacity="${r2(op)}" transform="translate(${r2(ix)} ${r2(yy)}) scale(${r2(kin)}) translate(${r2(-ix)} ${r2(-yy)})">${iconC(name, ix, yy, sz, { px: 9 * G.k })}${textEl(lbl, { x: ix, y: yy + sz / 2 + 50 * G.k, size: Math.round(32 * G.k), kind: 'body', fill: C.cream })}</g>`;
    };
    s += slot('sun', 'Ujutru', ts, tm - 0.12);
    s += slot('moon', 'Uveče', tm, tr - 0.12);
    s += slot('circle-check', fx.done || 'Rutina', tr, null);
    return s;
  },

  stairs(t, dur, fx, G) {
    const items = fx.items || [{}, {}, {}, {}, {}];
    const n = items.length;
    const fk = 0.42 * G.k;
    const run = 118 * G.k, rise = 78 * G.k;
    const bx = G.x + 150 * G.k, by = G.y + G.h - 40 * G.k;       // donji levi ugao prve stepenice
    const hops = items.map((_, i) => B(fx, i, 0.7 + i * 0.55));
    const tCrown = B(fx, fx.crownBeat ?? n, hops[n - 1] + 0.6);
    // stepenice: ulaze jedna po jedna (rastu odozdo)
    let s = '';
    for (let i = 0; i < n; i++) {
      const k = easeOutSmooth((t - (0.15 + i * 0.07)) / 0.4);
      if (k <= 0) continue;
      const x0 = bx + i * run, top = by - (i + 1) * rise, hh = (by - top) * k;
      s += `<rect x="${r2(x0)}" y="${r2(by - hh)}" width="${r2(run)}" height="${r2(hh)}" rx="${r2(10 * G.k)}" fill="${i === n - 1 && t > tCrown ? C.gold : C['navy-light']}" stroke="${C.gold}" stroke-width="${r2(5 * G.k)}"/>`;
      const txt = items[i].text;
      if (txt && k > 0.8) s += textEl(txt, { x: x0 + run / 2, y: by - hh + 42 * G.k, size: Math.round(28 * G.k), kind: 'body', fill: i === n - 1 && t > tCrown ? C.navy : C.cream, opacity: r2(clamp01((k - 0.8) * 5)) });
    }
    // lik: skace sa stepenice na stepenicu (luk), sletanje sa malim ugibom
    let stepI = -1, hopU = 1;
    hops.forEach((h, i) => { if (t >= h) { stepI = i; hopU = clamp01((t - h) / 0.42); } });
    const footX = (i) => (i < 0 ? bx - 70 * G.k : bx + i * run + run / 2);
    const footY = (i) => (i < 0 ? by : by - (i + 1) * rise);
    const fxp = footX(stepI - 1) + (footX(stepI) - footX(stepI - 1)) * easeSine(hopU);
    const fyp = footY(stepI - 1) + (footY(stepI) - footY(stepI - 1)) * easeSine(hopU) - Math.sin(Math.PI * hopU) * 60 * G.k;
    const land = stepI >= 0 ? Math.exp(-Math.pow((t - hops[stepI] - 0.44) / 0.07, 2)) * 0.08 : 0;
    const air = stepI >= 0 && hopU < 1;
    const win = t > tCrown + 0.25;
    const e = enter(t, 0.3);
    const p = {
      ...POSE, x: fxp, y: fyp - 154 * fk, k: fk * e.k, opacity: e.op, sy: 1 - land + (air ? 0.03 : 0),
      armL: win ? [-158, -12] : air ? [-40, 20] : [-8, 0], armR: win ? [158, 12] : air ? [40, -20] : [8, 0],
      legL: air ? [-8, 22] : [-2, 0], legR: air ? [8, -22] : [2, 0], crown: 0,
    };
    s += drawFigure(p, { crown: false });
    // kruna lebdi uspravno iznad poslednje stepenice, pa sleti na glavu (nakrivo udesno)
    const topX = footX(n - 1), topY = footY(n - 1) - 417 * fk - 40 * G.k;
    const hp = headPos({ ...p, k: fk });
    const target = [hp[0] + 17 * fk, hp[1] - 42 * fk];
    const cu = easeOutSmooth((t - tCrown) / 0.45);
    const bob = Math.sin(t * 3) * 7 * G.k * (1 - cu);
    const cx = topX + (target[0] - topX) * cu, cyy = topY + bob + (target[1] - topY) * cu;
    const ca = clamp01((t - 0.5) / 0.4);
    s += `<g opacity="${r2(ca)}">${crownPlaced({ ax: r2(cx), ay: r2(cyy), rot: r2(16 * cu), s: r2((1.25 - 0.41 * cu) * fk * 1000) / 1000, fill: C.gold })}</g>`;
    return s;
  },

  walk(t, dur, fx, G) {
    const fk = 0.5 * G.k, t1 = B(fx, 0, 0.5), t2 = B(fx, 1, dur * 0.6), e = enter(t);
    const travel = easeOutSmooth(t / 1.6);
    const fxp = G.x + (90 + 150 * travel) * G.k;
    const wp = walkPose(t * 1.7, 1);
    const p = { ...POSE, ...wp, x: fxp, y: ground(G, fk) - Math.abs(Math.sin(t * 1.7 * Math.PI * 2)) * 6 * G.k, k: fk * e.k, opacity: e.op };
    let s = drawFigure(p);
    // brojac
    const from = fx.from ?? 0, to = fx.to ?? 5000, to2 = fx.to2;
    let v = from + (to - from) * easeOutSmooth((t - (t1 - 0.4)) / 0.9);
    if (to2 != null && t > t2) v = to + (to2 - to) * easeOutSmooth((t - t2) / 0.7);
    const size = Math.round(118 * G.k), nx = G.x + 590 * G.k;
    const nk = pop(t, t1 - 0.45, 0.4);
    if (nk > 0) {
      const ny = G.cy + capHeight('display', size) / 2 - 16 * G.k;
      s += `<g opacity="${r2(Math.min(1, nk))}">${textEl(fmtSr(Math.round(v)), { x: nx, y: ny, size, fill: C.cream })}`;
      s += textEl(fx.unit || 'koraka', { x: nx, y: ny + 58 * G.k, size: Math.round(32 * G.k), kind: 'body', fill: C['gold-light'] }) + '</g>';
    }
    if (to2 != null) {
      const ck = pop(t, t2 + 0.15, 0.4);
      if (ck > 0) {
        const tx = `+${fmtSr(to2 - to)}`, cs = Math.round(34 * G.k), cw = 150 * G.k, chH = 58 * G.k, chx = nx + 150 * G.k, chy = G.y + 62 * G.k;
        s += `<g transform="translate(${r2(chx)} ${r2(chy)}) scale(${r2(ck)}) translate(${r2(-chx)} ${r2(-chy)})"><rect x="${r2(chx - cw / 2)}" y="${r2(chy - chH / 2)}" width="${r2(cw)}" height="${r2(chH)}" rx="${r2(chH / 2)}" fill="${C.gold}"/>${textEl(tx, { x: chx, y: chy + capHeight('body', cs) / 2, size: cs, kind: 'body', fill: C.navy })}</g>`;
      }
    }
    return s;
  },

  lift(t, dur, fx, G) {
    const fk = 0.5 * G.k, t0 = B(fx, 0, 0.4), e = enter(t);
    // potisak iznad glave: sake na stalnom razmaku (sipka se ne menja), lakti ka spolja
    const rep = 0.5 - 0.5 * Math.cos(Math.max(0, t - 0.5) * Math.PI * 2 / 1.3);   // 0 = kod ramena, 1 = gore
    const hy = -168 - 92 * rep, hx = 104;
    const fxp = G.x + 200 * G.k;
    const p = { ...POSE, x: fxp, y: ground(G, fk), k: fk * e.k, opacity: e.op,
      armL: armIK('L', [-hx, hy], 1), armR: armIK('R', [hx, hy], -1), sy: 1 - 0.02 * (1 - rep), legL: [-4, 4 * (1 - rep)], legR: [4, -4 * (1 - rep)] };
    let s = drawFigure(p);
    const hl = handPos(p, 'L'), hr = handPos(p, 'R');
    const mid = [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2];
    s += dumbbell(mid[0], mid[1], 2 * hx * fk + 96 * fk, { w: 12 * fk * 2, rot: 0 });
    // kalendar sa „1×“
    const ck = pop(t, t0, 0.45);
    if (ck > 0) {
      const cx = G.x + 570 * G.k, cyy = G.cy - 28 * G.k, sz = 150 * G.k;
      s += `<g transform="translate(${r2(cx)} ${r2(cyy)}) scale(${r2(ck)}) translate(${r2(-cx)} ${r2(-cyy)})">${iconC('calendar', cx, cyy, sz, { px: 8 * G.k })}`;
      s += textEl('1×', { x: cx, y: cyy + 30 * G.k + capHeight('display', 54 * G.k) / 2, size: Math.round(54 * G.k), fill: C.cream });
      s += textEl(fx.sub || 'nedeljno', { x: cx, y: cyy + sz / 2 + 48 * G.k, size: Math.round(32 * G.k), kind: 'body', fill: C['gold-light'] }) + '</g>';
    }
    return s;
  },

  coach(t, dur, fx, G) {
    const fk = 0.48 * G.k, t5 = B(fx, 0, 0.8), tb = B(fx, 1, dur * 0.6), e = enter(t);
    // pozdrav pesnicama: priblize se, ruke krenu jedna ka drugoj, pesnice se dodirnu (t5), mali odskok nazad
    const app = easeSine(clamp01((t - (t5 - 0.45)) / 0.4)) * (1 - easeSine(clamp01((t - (t5 + 0.55)) / 0.45)));
    const rec = Math.exp(-Math.pow((t - (t5 + 0.08)) / 0.07, 2));            // odskok posle dodira
    const ax = G.x + 290 * G.k + 22 * G.k * app, bxx = G.x + 526 * G.k - 22 * G.k * app, gy = ground(G, fk);
    const mid = (ax + bxx) / 2, fy = -140;                                     // visina pesnica (lokalno, kod ramena)
    const reach = (from, sign) => (mid - sign * (13 * G.k + rec * 10 * G.k) - from) / fk;
    const armA = armIK('R', [reach(ax, 1), fy], -1), armB = armIK('L', [reach(bxx, -1), fy], 1);
    const pa = { ...POSE, x: ax, y: gy, k: fk * e.k, opacity: e.op, armR: [4 + (armA[0] - 4) * app, armA[1] * app], head: 3 * Math.sin(t * 2) + 3 * app, lean: 4 * app };
    const pb = { ...POSE, x: bxx, y: gy, k: fk * e.k, opacity: e.op, armL: [-4 + (armB[0] + 4) * app, armB[1] * app], head: -3 * Math.sin(t * 2 + 1) - 3 * app, lean: -4 * app };
    if (t > tb) { const u = easeSine((t - tb) / 0.4); pa.armR = [4 + 140 * u, 30 * u]; pb.head = -8 * u; }
    let s = drawFigure(pa) + drawFigure(pb, { crown: false });
    // pesnice
    if (app > 0.05) for (const h of [handPos(pa, 'R'), handPos(pb, 'L')]) s += `<circle cx="${r2(h[0])}" cy="${r2(h[1])}" r="${r2(23 * fk * Math.min(1, app * 1.5))}" fill="${C.gold}"/>`;
    // trenutak dodira: kruzici se razlete iz mesta gde su se pesnice srele
    const d = t - t5;
    if (d > 0 && d < 0.6) { const c = [mid, gy + fy * fk]; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; const r = (16 + 70 * easeOutSmooth(d / 0.5)) * G.k; s += `<circle cx="${r2(c[0] + Math.cos(a) * r)}" cy="${r2(c[1] + Math.sin(a) * r)}" r="${r2(7 * G.k * (1 - d / 0.6))}" fill="${C['gold-light']}" opacity="${r2(1 - d / 0.6)}"/>`; } }
    // sijalica izmedju njih
    const bk = pop(t, tb, 0.45);
    if (bk > 0) {
      const lx = (G.x + 290 * G.k + G.x + 526 * G.k) / 2, ly = G.y + 78 * G.k;
      const lit = clamp01((t - tb - 0.3) / 0.3);
      s += `<g transform="translate(${r2(lx)} ${r2(ly)}) scale(${r2(bk)}) translate(${r2(-lx)} ${r2(-ly)})">${lit > 0 ? `<circle cx="${r2(lx)}" cy="${r2(ly - 6 * G.k)}" r="${r2(44 * G.k)}" fill="${C['gold-light']}" opacity="${r2(0.22 * lit)}"/>` : ''}${iconC('lightbulb', lx, ly, 70 * G.k, { px: 6 * G.k })}</g>`;
    }
    return s;
  },

  fight(t, dur, fx, G) {
    const fk = 0.66 * G.k, e = enter(t);
    const tIn = B(fx, 0, 0.4), tMad = B(fx, 1, 1.4);
    const hits = (fx._beats || []).slice(2);
    if (!hits.length) hits.push(dur * 0.6, dur * 0.7, dur * 0.8);
    const last = hits.length - 1;
    const RED = '#E5483B', CRUMB = '#B07A3E';
    const gy = ground(G, fk);
    // udarac: zamah pa brz povratak; lik se pri udarcu baci napred
    let ext = 0, lunge = 0;
    hits.forEach((th, i) => {
      const u = t < th ? easeIn(clamp01((t - (th - 0.11)) / 0.11)) : 1 - easeOutSmooth(clamp01((t - th) / 0.22));
      ext = Math.max(ext, u); lunge = Math.max(lunge, u * (i === last ? 46 : 30));
    });
    const mad = easeOutSmooth(clamp01((t - tMad) / 0.3));
    const jit = mad * (1 - ext) * 3.5 * Math.sin(t * 2 * Math.PI * 11);             // drhti od besa
    const fxp = G.x + 190 * G.k + lunge * G.k + jit;
    // predmet: lebdi (gore-dole, blago se njise); udarci ga odbace udesno i zarotiraju, pa se vrati
    const ow = (fx.objW || 360) * G.k, oh = ow * (G.img ? G.img.ratio : 0.42);
    const kIn = t < tIn ? 0 : easeOutBack(clamp01((t - tIn) / 0.5), 1.3);
    let rx = 0, rr = 0, sq = 0;
    hits.forEach((th, i) => {
      const d = t - th; if (d <= 0) return;
      const A = i === last ? 1.9 : 1;
      rx += A * 70 * Math.exp(-d * 6.5) * Math.sin(Math.min(d * 13, Math.PI * 0.5 + d * 9));
      rr += A * 9 * Math.exp(-d * 6) * Math.sin(d * 15);
      sq = Math.max(sq, A * 0.13 * Math.exp(-d * 26));
    });
    const ox = G.x + 340 * G.k + ow / 2 + rx * G.k + (1 - kIn) * 260 * G.k;
    const oy = G.cy - 18 * G.k + 9 * G.k * Math.sin((t - tIn) * 2.4) - (1 - kIn) * 120 * G.k;
    const orot = 3 * Math.sin((t - tIn) * 1.7) + rr - (1 - kIn) * 25;
    let s = '';
    if (kIn > 0) {
      const cl = `${G.id}ob`;
      s += `<defs><clipPath id="${cl}"><rect x="${r2(-ow / 2)}" y="${r2(-oh / 2)}" width="${r2(ow)}" height="${r2(oh)}" rx="${r2(10 * G.k)}"/></clipPath>`
        + `<filter id="${G.id}os" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="${r2(14 * G.k)}" stdDeviation="${r2(12 * G.k)}" flood-color="#000" flood-opacity="0.45"/></filter></defs>`;
      // senka na podu (lebdi)
      s += `<ellipse cx="${r2(ox)}" cy="${r2(G.y + G.h - 26 * G.k)}" rx="${r2(ow * 0.34 * (1 - 0.15 * Math.sin((t - tIn) * 2.4)))}" ry="${r2(9 * G.k)}" fill="#000" opacity="${r2(0.28 * Math.min(1, kIn))}"/>`;
      s += `<g opacity="${r2(clamp01((t - tIn) / 0.15))}" transform="translate(${r2(ox)} ${r2(oy)}) rotate(${r2(orot)}) scale(${r2((1 - sq) * Math.min(1.2, kIn) * 1000) / 1000} ${r2((1 + sq * 0.6) * Math.min(1.2, kIn) * 1000) / 1000})">`;
      s += `<g filter="url(#${G.id}os)">${G.img ? `<g clip-path="url(#${cl})"><image href="${G.img.uri}" x="${r2(-ow / 2)}" y="${r2(-oh / 2)}" width="${r2(ow)}" height="${r2(oh)}" preserveAspectRatio="none"/></g>` : `<rect x="${r2(-ow / 2)}" y="${r2(-oh / 2)}" width="${r2(ow)}" height="${r2(oh)}" rx="10" fill="${C.cream}"/>`}</g>`;
      s += `<rect x="${r2(-ow / 2)}" y="${r2(-oh / 2)}" width="${r2(ow)}" height="${r2(oh)}" rx="${r2(10 * G.k)}" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="${r2(3 * G.k)}"/>`;
      s += '</g>';
    }
    // lik: gard (pesnice ispred brade), pri udarcu desna ruka ide pravo u predmet
    const p = { ...POSE, x: fxp, y: gy, k: fk * e.k, opacity: e.op, lean: 3 + 7 * mad + 6 * ext, head: 4 * mad, sy: 1 + 0.015 * Math.sin(t * 9) * mad };
    const guardR = armIK('R', [40, -168], -1), guardL = armIK('L', [-8, -176], 1);
    const restR = [4, 0], restL = [-4, 0];
    // na „iznervira se“: pesnice gore i tresu se
    const shakeA = mad * (1 - clamp01((t - (hits[0] - 0.35)) / 0.25));
    const upR = armIK('R', [110, -250 + 10 * Math.sin(t * 40)], -1), upL = armIK('L', [-110, -250 + 10 * Math.sin(t * 40 + 1)], 1);
    const mixA = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const guardK = mad * (1 - shakeA);
    let aR = mixA(mixA(restR, guardR, guardK), upR, shakeA), aL = mixA(mixA(restL, guardL, guardK), upL, shakeA);
    if (ext > 0) {
      const tx = ox - ow / 2 + 14 * G.k, ty = oy;
      const loc = [(tx - p.x) / p.k + 0, (ty - p.y) / p.k];
      const punchR = armIK('R', [loc[0], loc[1]], -1);
      aR = mixA(aR, punchR, ext);
    }
    p.armR = aR; p.armL = aL;
    // lice: ljute obrve + namrsten osmeh, u lokalnim koordinatama glave
    const J = joints(p), hd = J.head;
    const face = mad > 0.02 ? `<g fill="none" stroke="${C.gold}" stroke-width="7" stroke-linecap="round" opacity="${r2(mad)}">`
      + `<path d="M${r2(hd[0] - 17)} ${r2(hd[1] - 13)} L${r2(hd[0] - 4)} ${r2(hd[1] - 4)} M${r2(hd[0] + 4)} ${r2(hd[1] - 4)} L${r2(hd[0] + 17)} ${r2(hd[1] - 13)}"/>`
      + `<path d="M${r2(hd[0] - 10)} ${r2(hd[1] + 14)} Q${r2(hd[0])} ${r2(hd[1] + 6)} ${r2(hd[0] + 10)} ${r2(hd[1] + 14)}"/></g>` : '';
    s += drawFigure(p, { extra: face });
    if (ext > 0.05) { const hp = handPos(p, 'R'); s += `<circle cx="${r2(hp[0])}" cy="${r2(hp[1])}" r="${r2(24 * fk * Math.min(1, ext * 1.4))}" fill="${C.gold}"/>`; }
    if (guardK > 0.3 && ext < 0.5) for (const sd of ['R', 'L']) { if (sd === 'R' && ext > 0.05) continue; const hp = handPos(p, sd); s += `<circle cx="${r2(hp[0])}" cy="${r2(hp[1])}" r="${r2(21 * fk * guardK)}" fill="${C.gold}"/>`; }
    // znak besa (crveni „krst“ od cetiri luka) pored glave + para iz glave
    const hw = headPos(p);
    if (mad > 0.02) {
      const pulse = 1 + 0.18 * Math.max(0, Math.sin(t * 14)), am = 14 * G.k * pulse * easeOutBack(clamp01((t - tMad) / 0.35), 2);
      const ax = hw[0] - 52 * G.k, ay = hw[1] - 30 * G.k;   // levo od glave (desno je kruna)
      let v = '';
      for (let q = 0; q < 4; q++) { const rot = q * 90 + 45; v += `<path transform="translate(${r2(ax)} ${r2(ay)}) rotate(${rot})" d="M${r2(-am * 0.35)} ${r2(-am * 1.1)} Q${r2(-am * 0.3)} ${r2(-am * 0.3)} ${r2(-am * 1.1)} ${r2(-am * 0.35)}"/>`; }
      s += `<g fill="none" stroke="${RED}" stroke-width="${r2(6.5 * G.k)}" stroke-linecap="round" opacity="${r2(mad)}">${v}</g>`;
      for (let i = 0; i < 6; i++) {
        const life = 0.7, ph = ((t - tMad + i * 0.23) % life) / life; if (t < tMad + i * 0.05) continue;
        const sd = i % 2 ? 1 : -1;
        const px = hw[0] + sd * (22 + 26 * ph) * G.k, py = hw[1] - (24 + 70 * ph) * G.k;
        s += `<circle cx="${r2(px)}" cy="${r2(py)}" r="${r2((7 + 12 * ph) * G.k)}" fill="#FFFFFF" opacity="${r2(0.55 * Math.sin(Math.PI * ph) * mad)}"/>`;
      }
    }
    // udar: zvezda (strip), zraci i mrvice keksa
    hits.forEach((th, i) => {
      const d = t - th; if (d < 0 || d > 0.55) return;
      const big = i === last ? 1.45 : 1;
      const cx = G.x + 340 * G.k + 8 * G.k, cyy = G.cy - 18 * G.k;
      const k1 = easeOutBack(clamp01(d / 0.14), 2), fa = 1 - clamp01((d - 0.16) / 0.25);
      let star = ''; const N = 10, R1 = 52 * G.k * big * k1, R0 = R1 * 0.5;
      for (let j = 0; j < N * 2; j++) { const a = (j / (N * 2)) * Math.PI * 2 + i; const r = j % 2 ? R0 : R1 * (0.85 + 0.15 * Math.sin(j * 3.1)); star += `${j ? 'L' : 'M'}${r2(cx + Math.cos(a) * r)} ${r2(cyy + Math.sin(a) * r)}`; }
      s += `<path d="${star}Z" fill="${C['gold-light']}" stroke="#FFFFFF" stroke-width="${r2(4 * G.k)}" stroke-linejoin="round" opacity="${r2(fa * 0.95)}"/>`;
      for (let j = 0; j < 7; j++) {
        const a = -Math.PI * 0.75 + (j / 6) * Math.PI * 1.5 + i * 0.4, rr0 = (30 + 90 * easeOutSmooth(d / 0.35)) * G.k * big;
        const x = cx + Math.cos(a) * rr0, y = cyy + Math.sin(a) * rr0 + grav(d) * 0.25 * G.k;
        s += `<rect x="${r2(x - 5 * G.k)}" y="${r2(y - 4 * G.k)}" width="${r2(10 * G.k)}" height="${r2(8 * G.k)}" rx="2" fill="${CRUMB}" transform="rotate(${r2(j * 47 + d * 600)} ${r2(x)} ${r2(y)})" opacity="${r2(1 - d / 0.55)}"/>`;
      }
    });
    return s;
  },

  phone(t, dur, fx, G) {
    const fk = 0.5 * G.k, t0 = B(fx, 0, 0.5), tt = B(fx, 1, dur * 0.55), tcr = B(fx, 2, dur - 0.9), e = enter(t);
    const fxp = G.x + 150 * G.k;
    const N = fx.dots || 7, FL = 0.6;
    const launch = (i) => t0 + i * Math.max(0.3, (tcr - FL - t0) / (N - 1));       // poslednja tacka slece tacno na kruni (tcr)
    let tap = 0; for (let i = 0; i < N; i++) tap = Math.max(tap, Math.exp(-Math.pow((t - launch(i) + 0.04) / 0.07, 2)));
    const p = { ...POSE, x: fxp, y: ground(G, fk), k: fk * e.k, opacity: e.op, armR: [12, -128 - tap * 6], armL: [-12, 128], head: 10 };
    let s = drawFigure(p);
    const hd = handPos(p, 'R');
    const ph = [hd[0] - 4 * G.k, hd[1] - 8 * G.k];
    s += phone(ph[0], ph[1], 40 * G.k, { lw: 7 * G.k, glow: clamp01((t - t0 + 0.3) / 0.3) });
    // grafikon desno: tacke stizu jedna po jedna iz telefona
    const X0 = G.x + 330 * G.k, X1 = G.x + 760 * G.k, Y0 = G.y + G.h - 60 * G.k, Y1 = G.y + 90 * G.k;
    const val = (i) => 0.1 + 0.85 * (i / (N - 1)) + 0.06 * Math.sin(i * 2.3) * (1 - i / N);
    const ptX = (i) => X0 + (X1 - X0) * (i / (N - 1)), ptY = (i) => Y0 - (Y0 - Y1) * val(i);
    const arrive = (i) => launch(i) + FL;
    let line = '', dots = '';
    for (let i = 0; i < N; i++) {
      const d = t - launch(i);
      if (d <= 0) continue;
      const u = easeOutSmooth(Math.min(1, d / FL));
      const x = ph[0] + (ptX(i) - ph[0]) * u, y = ph[1] + (ptY(i) - ph[1]) * u - Math.sin(Math.PI * u) * 80 * G.k;
      if (u >= 1) line += `${line ? 'L' : 'M'}${r2(ptX(i))} ${r2(ptY(i))}`;
      dots += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(10 * G.k)}" fill="${u >= 1 ? C.cream : C['gold-light']}"/>`;
    }
    if (line) s += `<path d="${line}" fill="none" stroke="${C.gold}" stroke-width="${r2(8 * G.k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += dots;
    // naslov i kruna na poslednjoj tacki
    const lk = clamp01((t - tt) / 0.3);
    if (lk > 0) s += label(fx.lineLabel || 'Tvoj napredak', G.x + 330 * G.k, G.y + 34 * G.k, lk);
    const ck = clamp01((t - tcr + 0.05) / 0.35);
    if (ck > 0) s += crownUp(ptX(N - 1), ptY(N - 1) - 50 * G.k - (1 - easeOutSmooth(ck)) * 30 * G.k, 64 * G.k, { opacity: ck });
    return s;
  },
};
