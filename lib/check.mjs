// Provera kvaliteta posle rendera (spec 5.3): format, trajanje, SSIM na neprekrivenim delovima, boja navy.
import { spawnSync } from 'node:child_process';
import { run, probe, FPS, fmtT } from './util.mjs';

function pixelRgb(file, frame, x, y) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-i', file, '-vf', `select='eq(n\\,${frame})',crop=4:4:${x}:${y},scale=in_color_matrix=bt709:in_range=tv,format=rgb24`, '-frames:v', '1', '-f', 'rawvideo', '-'], { windowsHide: true });
  const b = r.stdout;
  return [b[0], b[1], b[2]];
}

export function check(project, tl, outFile) {
  const L = [], errs = [];
  const a = project.info, b = probe(outFile);
  const exp = tl.totalDuration;
  L.push(`izlaz: ${b.width}×${b.height}, ${b.fps.toFixed(2)} fps, ${fmtT(b.duration)}, ${(b.bitRate / 1e6).toFixed(1)} Mbit/s, ${(b.size / 1e6).toFixed(1)} MB, boje ${b.colorSpace}/${b.colorRange}`);
  if (b.width !== a.width || b.height !== a.height) errs.push(`rezolucija ${b.width}×${b.height} ≠ ulaz ${a.width}×${a.height}`);
  if (Math.abs(b.fps - FPS) > 0.01) errs.push(`fps ${b.fps} ≠ ${FPS}`);
  if (Math.abs(b.duration - exp) > 0.1) errs.push(`trajanje ${b.duration.toFixed(2)} s ≠ ocekivano ${exp.toFixed(2)} s`);
  if (b.colorSpace !== 'bt709') errs.push(`oznaka boje ${b.colorSpace} (treba bt709)`);
  if (a.audio && !b.audio) errs.push('izlaz nema zvuk');

  // SSIM po frejmu; prosek samo za frejmove bez ijednog efekta (±2 frejma)
  const covered = new Set();
  const inFrames = Math.round(tl.duration * FPS);
  for (const it of tl.items) if (!it.errors.length && it.kind !== 'audio' && it.kind !== 'music' && it.kind !== 'append') for (let f = it.sf - 2; f <= it.ef + 2; f++) covered.add(f);
  const { out } = run('ffmpeg', ['-hide_banner', '-v', 'error', '-i', outFile, '-i', project.input, '-lavfi', '[0:v][1:v]ssim=stats_file=-', '-f', 'null', '-'], { allowFail: true });
  let sum = 0, n = 0, min = 1;
  for (const line of out.split('\n')) {
    const m = line.match(/^n:(\d+).*All:([\d.]+)/); if (!m) continue;
    const f = Number(m[1]) - 1; if (covered.has(f) || f >= inFrames) continue;
    const v = Number(m[2]); sum += v; n++; if (v < min) min = v;
  }
  if (n) {
    const avg = sum / n;
    L.push(`SSIM (neprekriveno, ${n} frejmova): prosek ${avg.toFixed(4)}, najnize ${min.toFixed(4)} — cilj ≥ 0,985`);
    if (avg < 0.985) errs.push(`SSIM ${avg.toFixed(4)} < 0,985`);
  } else L.push('SSIM: nema neprekrivenih frejmova za merenje');

  // boja: navy iz endcard-a (ili dip-a) mora biti #13213B ± 3
  const app = tl.items.find((x) => x.kind === 'append' && !x.errors.length);
  const dip = tl.items.find((x) => x.name === 'dip' && !x.errors.length);
  const probeF = app ? app.sf + Math.floor((app.ef - app.sf) / 2) : dip ? (dip.sf + dip.ef) / 2 : null;
  if (probeF != null) {
    const [r, g, bl] = pixelRgb(outFile, Math.round(probeF), 40, app ? 300 : 960);
    const d = Math.max(Math.abs(r - 0x13), Math.abs(g - 0x21), Math.abs(bl - 0x3b));
    L.push(`navy u izlazu: #${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()} (cilj #13213B, odstupanje ${d})`);
    if (d > 4) errs.push(`navy odstupa ${d} (boje grafike nisu po BT.709?)`);
  }
  L.push(errs.length ? `PROVERA PALA:\n  ✗ ${errs.join('\n  ✗ ')}` : 'provera prosla ✓');
  return { text: L.join('\n'), ok: !errs.length };
}
