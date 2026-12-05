// Analiza kadra: polozaj lica (UltraFace RFB-320, ONNX, CPU) i pokret (razlika kadrova).
// Kadar: talking head u sredini, do struka, donje 3/4; gore 1/4 slobodno. Pozadina: staticna zavesa
// (bordo-siva, zuto svetlo iza), LED spreda. Zato je pokret = osoba, a globalne promene svetla se oduzimaju.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { rel, W, H, writeJson, fmtT } from './util.mjs';

const FACE_FPS = 4, MOTION_FPS = 10;
const MW = 136, MH = 240;                  // velicina za pokret

function rawFrames(input, vf, bytesPerFrame) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-i', input, '-an', '-vf', vf, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30, windowsHide: true });
  if (r.status !== 0) throw new Error('ffmpeg (analiza) nije uspeo: ' + String(r.stderr).slice(-400));
  const buf = r.stdout, n = Math.floor(buf.length / bytesPerFrame);
  return Array.from({ length: n }, (_, i) => buf.subarray(i * bytesPerFrame, (i + 1) * bytesPerFrame));
}

function iou(a, b) {
  const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[2], b[2]), y1 = Math.min(a[3], b[3]);
  const i = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i || 1);
}

async function detectFaces(input) {
  const ort = (await import('onnxruntime-node')).default;
  const sess = await ort.InferenceSession.create(rel('models', 'ultraface-rfb-320.onnx'), { logSeverityLevel: 3 });
  ort.env.logLevel = 'error';
  // gornje 3/4 kadra (1080x1440) -> 180x240, dopunjeno na 320x240 (ulaz modela)
  const PADX = 70, SW = 180;
  const frames = rawFrames(input, `fps=${FACE_FPS},crop=${W}:1440:0:0,scale=${SW}:240,pad=320:240:${PADX}:0,format=rgb24`, 320 * 240 * 3);
  const out = [];
  const plane = 320 * 240;
  const data = new Float32Array(3 * plane);
  for (let f = 0; f < frames.length; f++) {
    const px = frames[f];
    for (let i = 0; i < plane; i++) { data[i] = (px[i * 3] - 127) / 128; data[plane + i] = (px[i * 3 + 1] - 127) / 128; data[2 * plane + i] = (px[i * 3 + 2] - 127) / 128; }
    const res = await sess.run({ input: new ort.Tensor('float32', data, [1, 3, 240, 320]) });
    const sc = res.scores.data, bx = res.boxes.data;
    const cand = [];
    for (let i = 0; i < sc.length / 2; i++) if (sc[i * 2 + 1] > 0.7) cand.push({ s: sc[i * 2 + 1], b: [bx[i * 4], bx[i * 4 + 1], bx[i * 4 + 2], bx[i * 4 + 3]] });
    cand.sort((a, b) => b.s - a.s);
    const keep = [];
    for (const c of cand) if (!keep.some((k) => iou(k.b, c.b) > 0.3)) keep.push(c);
    const toFull = (b) => {
      const x0 = ((b[0] * 320 - PADX) / SW) * W, x1 = ((b[2] * 320 - PADX) / SW) * W;
      const y0 = b[1] * 1440, y1 = b[3] * 1440;
      return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
    };
    // najveci (najblizi kameri) je govornik
    const faces = keep.map((k) => ({ ...toFull(k.b), score: +k.s.toFixed(2) })).filter((b) => b.w > 40).sort((a, b) => b.w * b.h - a.w * a.h);
    out.push({ t: +(f / FACE_FPS).toFixed(2), face: faces[0] || null, others: faces.length - 1 });
  }
  return out;
}

function detectMotion(input) {
  const frames = rawFrames(input, `fps=${MOTION_FPS},scale=${MW}:${MH},format=gray`, MW * MH);
  const out = [];
  const n = MW * MH;
  const diff = new Uint8Array(n);
  for (let f = 1; f < frames.length; f++) {
    const a = frames[f - 1], b = frames[f];
    // globalna promena svetla (zavesa, LED): oduzmi srednju razliku osvetljenja
    let sum = 0; for (let i = 0; i < n; i++) sum += b[i] - a[i];
    const g = sum / n;
    let cnt = 0, x0 = MW, y0 = MH, x1 = -1, y1 = -1;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(b[i] - a[i] - g);
      diff[i] = d > 18 ? 1 : 0;
      if (diff[i]) { cnt++; const x = i % MW, y = (i / MW) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const energy = cnt / n;
    out.push({ t: +(f / MOTION_FPS).toFixed(2), e: +energy.toFixed(4), cut: energy > 0.35, box: cnt > 20 ? { x: Math.round((x0 / MW) * W), y: Math.round((y0 / MH) * H), w: Math.round(((x1 - x0 + 1) / MW) * W), h: Math.round(((y1 - y0 + 1) / MH) * H) } : null });
  }
  return out;
}

const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

export async function analyze(project) {
  const faces = await detectFaces(project.input);
  const motion = detectMotion(project.input);
  const fs = faces.filter((f) => f.face).map((f) => f.face);
  const med = fs.length ? { x: median(fs.map((b) => b.x)), y: median(fs.map((b) => b.y)), w: median(fs.map((b) => b.w)), h: median(fs.map((b) => b.h)) } : null;
  const range = fs.length ? { x0: Math.min(...fs.map((b) => b.x)), x1: Math.max(...fs.map((b) => b.x + b.w)), y0: Math.min(...fs.map((b) => b.y)), y1: Math.max(...fs.map((b) => b.y + b.h)) } : null;
  const result = {
    version: 1, input: path.basename(project.input), faceFps: FACE_FPS, motionFps: MOTION_FPS,
    faceMedian: med, faceRange: range, faceCoverage: +(fs.length / Math.max(1, faces.length)).toFixed(2),
    faces, motion,
  };
  writeJson(project.analysisFile, result);
  return result;
}

/** Okvir lica u vremenskom prozoru (unija + 10% margine); bez podataka: medijana ili null. */
export function faceIn(an, t0, t1) {
  if (!an) return null;
  const hits = an.faces.filter((f) => f.face && f.t >= t0 - 0.25 && f.t <= t1 + 0.25).map((f) => f.face);
  const src = hits.length ? hits : an.faceMedian ? [an.faceMedian] : [];
  if (!src.length) return null;
  const x0 = Math.min(...src.map((b) => b.x)), y0 = Math.min(...src.map((b) => b.y));
  const x1 = Math.max(...src.map((b) => b.x + b.w)), y1 = Math.max(...src.map((b) => b.y + b.h));
  const mx = (x1 - x0) * 0.1, my = (y1 - y0) * 0.12;
  return { x: Math.round(x0 - mx), y: Math.round(y0 - my * 1.6), w: Math.round(x1 - x0 + 2 * mx), h: Math.round(y1 - y0 + my * 2.6) };
}

/** Kratak tekstualni izvestaj za Claude. */
export function analysisText(an) {
  if (!an) return 'Analiza nije pokrenuta (node rkv.mjs analyze <klip>).';
  const L = [];
  const m = an.faceMedian;
  if (m) {
    L.push(`lice (medijana): x ${m.x}-${m.x + m.w}, y ${m.y}-${m.y + m.h} · pronadjeno u ${Math.round(an.faceCoverage * 100)}% uzoraka`);
    const r = an.faceRange;
    L.push(`lice (raspon kroz klip): x ${r.x0}-${r.x1}, y ${r.y0}-${r.y1}`);
    L.push(`slobodno iznad glave: y 220-${Math.max(220, r.y0 - 30)} (gornja zona za materijale)`);
  } else L.push('lice nije pronadjeno (proveri kadar)');
  const mv = an.motion.filter((x) => !x.cut);
  const avg = mv.reduce((s, x) => s + x.e, 0) / Math.max(1, mv.length);
  L.push(`pokret: prosek ${(avg * 100).toFixed(1)}% piksela po frejmu`);
  // najjaci trenuci pokreta (gestovi), razmaknuti bar 1,5 s
  const peaks = [];
  for (const x of [...mv].sort((a, b) => b.e - a.e)) {
    if (x.e < avg * 2.5 || peaks.length >= 6) break;
    if (!peaks.some((p) => Math.abs(p.t - x.t) < 1.5)) peaks.push(x);
  }
  if (peaks.length) L.push('jaci pokreti: ' + peaks.sort((a, b) => a.t - b.t).map((p) => `${fmtT(p.t)}${p.box ? ` (x ${p.box.x}-${p.box.x + p.box.w}, y ${p.box.y}-${p.box.y + p.box.h})` : ''}`).join(' · '));
  const cuts = an.motion.filter((x) => x.cut).map((x) => fmtT(x.t));
  if (cuts.length) L.push(`nagle promene celog kadra (verovatni rezovi): ${cuts.join(', ')}`);
  return L.join('\n');
}
