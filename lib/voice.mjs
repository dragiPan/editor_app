// „audio“ u edit.json: doterivanje glasa za drustvene mreze (domaci snimak, mikrofon na slusalicama).
// "audio": {
//   "src": "glas.wav",                  // opciono: zaseban izvoz zvuka umesto zvuka iz videa (ista duzina)
//   "knocks": true | [[od, do], ...],   // udarci (kucanje po laptopu): auto (lib/knocks.py, Demucs) ili rucno; false = bez
//   "voice": true,                      // EQ + de-esser + kompresija (false = samo glasnoca)
//   "denoise": 12,                     // dB: uklanjanje stalnog suma sobe ispod govora (podrazumevano iskljuceno)
//   "bed": 8,                           // dB: zadrzi tihu muziku iz snimka na istom odnosu prema glasu (podrazumevano iskljuceno)
//   "lufs": -14,                        // ciljna glasnoca (Instagram, TikTok)
//   "eq": { "box": -3, "presence": 3.5, "air": 3 }   // dB: kutija ~500 Hz, prisustvo ~3 kHz, vazduh iznad 7,5 kHz
// }
// Ulaz je zvuk klipa (ili rezultat „quiet“); rezultat je WAV u kesu, ulaz se ne menja.
import { existsSync, statSync, renameSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash } from './util.mjs';

const SR = 48000;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const KNOCKS_PY = path.join(HERE, 'knocks.py');

function run(cmd, args, what, opts = {}) {
  const r = spawnSync(cmd, args, { maxBuffer: 1 << 28, ...opts });
  if (r.status !== 0) throw new Error(`audio: ${what} nije uspelo: ${(r.stderr || '').toString().slice(-1500)}`);
  return r;
}

export function voiceChain(opt = {}) {
  const eq = { box: -3, presence: 3.5, air: 3, ...(opt.eq || {}) };
  if (opt.voice === false) return [];
  return [
    ...(opt.denoise ? [`afftdn=nr=${Number(opt.denoise)}:nf=-70:tn=1`, 'atrim=start_sample=1200', 'asetpts=PTS-STARTPTS', 'apad=pad_len=1200']   /* afftdn kasni 25 ms (izmereno) */ : []),
    'highpass=f=75:poles=2',                                   // tutanj, udarci u stolu, „bum“ bliskog mikrofona
    `equalizer=f=500:t=q:w=1.0:g=${eq.box}`,                   // „kutija“ (zatvoren zvuk slusalica)
    `equalizer=f=3000:t=q:w=0.9:g=${eq.presence}`,             // razumljivost
    `highshelf=f=7500:g=${eq.air}`,                            // vazduh
    'deesser=i=0.35:m=0.5:f=0.5',
    // „bed“: tiha muzika/prostor ispod glasa je u istom zvuku; blago je spusti u pauzama koliko je kompresija podigne
    ...(opt.bed ? [`agate=threshold=-38dB:ratio=2:range=${-Math.abs(Number(opt.bed))}dB:attack=5:release=180:knee=4:detection=rms`] : []),
    'acompressor=threshold=-24dB:ratio=3:attack=8:release=120:knee=4:makeup=3dB',
  ];
}

export function voiceAudio(src, opt, cacheDir) {
  if (!opt || opt === false) return null;
  const o = typeof opt === 'object' ? opt : {};
  const knocks = o.knocks ?? true;
  const lufs = Number(o.lufs ?? -14);
  const chain = voiceChain(o);
  const st = statSync(src);
  const ver = [statSync(KNOCKS_PY).size, chain, 'v1'];
  const out = path.join(cacheDir, `zvuk-glas-${hash([path.basename(src), st.size, st.mtimeMs, knocks, lufs, ver])}.wav`);
  if (existsSync(out)) return out;

  let cur = src;
  const tmp = [];
  if (knocks) {
    const raw = path.join(cacheDir, 'glas-ulaz.f32'), clean = path.join(cacheDir, 'glas-bez-udaraca.f32');
    const rep = path.join(cacheDir, '..', '_udarci.json');
    run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-map', '0:a:0', '-ac', '2', '-ar', String(SR), '-f', 'f32le', raw], 'dekodiranje zvuka');
    const args = [KNOCKS_PY, raw, clean, rep];
    if (Array.isArray(knocks)) { const mf = path.join(cacheDir, 'glas-rucni.json'); writeFileSync(mf, JSON.stringify(knocks)); args.push(mf); tmp.push(mf); }
    console.log('  uklanjanje udaraca (Demucs)...');
    const r = run('python', args, 'uklanjanje udaraca', { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    process.stdout.write('  ' + r.stdout.toString());
    tmp.push(raw, clean);
    cur = clean;
  }
  const inArgs = cur === src ? ['-i', src, '-map', '0:a:0'] : ['-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', cur];
  const pre = ['aresample=48000', ...chain].join(',');
  // glasnoca u dva prolaza (linearno, bez pumpanja)
  const m = run('ffmpeg', ['-hide_banner', '-nostats', ...inArgs, '-af', `${pre},loudnorm=I=${lufs}:TP=-1.5:LRA=11:print_format=json`, '-f', 'null', '-'], 'merenje glasnoce');
  const js = JSON.parse(m.stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/s)[0]);
  const ln = `loudnorm=I=${lufs}:TP=-1.5:LRA=11:measured_I=${js.input_i}:measured_TP=${js.input_tp}:measured_LRA=${js.input_lra}:measured_thresh=${js.input_thresh}:offset=${js.target_offset}:linear=true`;
  console.log(`  glas: ${chain.length ? 'EQ, de-esser, kompresija, ' : ''}glasnoca ${js.input_i} -> ${lufs} LUFS`);
  run('ffmpeg', ['-v', 'error', '-y', ...inArgs, '-af', `${pre},${ln},aresample=48000`, '-ar', String(SR), '-c:a', 'pcm_s24le', out + '.tmp.wav'], 'obrada glasa');
  renameSync(out + '.tmp.wav', out);
  for (const f of tmp) try { unlinkSync(f); } catch {}
  return out;
}
