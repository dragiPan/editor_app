// Jedan ffmpeg filtergraf za ceo klip (spec 5.2): tranzicije/freeze na osnovi, slojevi preko, endcard na kraj, zvuk.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { renderSequence, regionOf, closePool, FULL } from './layers.mjs';
import { generate } from './sfxgen.mjs';
import { FPS, runFfmpeg, W, H } from './util.mjs';
import { C } from './brand.mjs';

const RGB2YUV = 'format=rgba,scale=out_color_matrix=bt709:out_range=tv';   // grafika -> BT.709 tv range (spec 3.3)

/**
 * mode: 'final' | 'draft'. window: [t0, t1] za --only (sekunde izlaza).
 * Vraca { args, total } spremno za runFfmpeg.
 */
export async function buildGraph(project, tl, { mode = 'final', window = null, outFile }) {
  const T0 = Date.now();
  const S = mode === 'draft' ? 0.5 : 1;                       // nacrt: cela obrada u pola rezolucije
  const SW = Math.round(W * S), SH = Math.round(H * S);
  const items = tl.items.filter((x) => !x.errors.length);
  const inputs = [['-i', project.input]];
  const F = [];
  const addInput = (args) => { inputs.push(args); return inputs.length - 1; };
  const lbl = (() => { let n = 0; return (p = 'v') => `${p}${n++}`; })();

  // 1) osnova: segmenti sa tranzicijama (xfade/mask) i freeze, bez promene trajanja
  const ops = items.filter((x) => ['xfade', 'mask', 'freeze'].includes(x.kind)).sort((a, b) => a.sf - b.sf);
  let base = '0:v';
  const src = S < 1 ? `scale=${SW}:${SH}:flags=bicubic,` : '';
  const prep = 'setpts=PTS-STARTPTS,format=yuv420p,setsar=1';
  if (ops.length) {
    const pieces = [];
    let cur = 0;
    const needs = [];
    for (const op of ops) {
      if (op.sf > cur) needs.push({ type: 'seg', a: cur, b: op.sf });
      needs.push({ type: op.kind, op });
      cur = op.ef;
    }
    needs.push({ type: 'seg', a: cur, b: null });
    const nSplit = needs.reduce((s, n) => s + (n.type === 'seg' || n.type === 'freeze' ? 1 : 2), 0);
    const outs = Array.from({ length: nSplit }, () => lbl('s'));
    F.push(`[0:v]${src}format=yuv420p,setsar=1,split=${nSplit}${outs.map((o) => `[${o}]`).join('')}`);
    let k = 0;
    for (const n of needs) {
      const out = lbl('p');
      if (n.type === 'seg') {
        F.push(`[${outs[k++]}]trim=start_frame=${n.a}${n.b != null ? `:end_frame=${n.b}` : ''},${prep}[${out}]`);
      } else if (n.type === 'freeze') {
        const len = n.op.ef - n.op.sf;
        F.push(`[${outs[k++]}]trim=start_frame=${n.op.sf}:end_frame=${n.op.sf + 1},${prep},tpad=stop_mode=clone:stop=${len - 1}[${out}]`);
      } else {
        const { sf, ef, fx } = n.op;
        const c = (sf + ef) / 2, h = (ef - sf) / 2, d = ((ef - sf) / FPS).toFixed(4);
        const A = lbl('a'), B = lbl('b');
        F.push(`[${outs[k++]}]trim=start_frame=${c - h}:end_frame=${c},${prep},tpad=stop_mode=clone:stop=${h}[${A}]`);
        F.push(`[${outs[k++]}]trim=start_frame=${c}:end_frame=${c + h},${prep},tpad=start_mode=clone:start=${h}[${B}]`);
        if (n.type === 'xfade') {
          F.push(`[${A}][${B}]xfade=transition=${n.op.preset.xfade(fx)}:duration=${d}:offset=0,format=yuv420p[${out}]`);
        } else {
          const built = n.op.preset.build(fx, {});
          const seq = await renderSequence({ cacheDir: project.cacheDir, key: ['mask', n.op.preset.name, fx, ef - sf], frames: ef - sf, frameFn: (t) => built.frame(t, (ef - sf) / FPS), scale: S });
          const mi = addInput(seq.input);
          const M = lbl('m'), Ba = lbl('ba'), Bm = lbl('bm');
          F.push(`[${mi}:v]format=gray,setpts=PTS-STARTPTS,trim=end_frame=${ef - sf}[${M}]`);
          F.push(`[${B}]format=yuva420p[${Ba}]`);
          F.push(`[${Ba}][${M}]alphamerge[${Bm}]`);
          F.push(`[${A}][${Bm}]overlay=format=yuv420:shortest=1,format=yuv420p[${out}]`);
        }
      }
      pieces.push(out);
    }
    const out = lbl('base');
    F.push(`${pieces.map((p) => `[${p}]`).join('')}concat=n=${pieces.length}:v=1:a=0,settb=1/${FPS},setpts=N[${out}]`);
    base = out;
  }

  // 1b) cist snimak (bez titlova) ispod efekata koji pokrivaju ceo kadar ili zonu titlova; meki prelaz (titlovi se istope)
  if (project.clean) {
    for (const it of items.filter((x) => x.useClean)) {
      if (base === '0:v') { F.push(`[0:v]${src}format=yuv420p,setsar=1[b0]`); base = 'b0'; }
      const st = it.sf / FPS, d = (it.ef - it.sf) / FPS;
      const fi = it.sf === 0 ? 0 : Math.min(0.35, d / 3), fo = it.end >= tl.duration - 0.25 ? 0 : Math.min(0.3, d / 3);   // do kraja klipa: bez povratka titlova
      const ci = addInput(['-ss', st.toFixed(4), '-t', (d + 0.1).toFixed(4), '-i', project.clean]);
      const c = lbl('c'), nx = lbl('v');
      F.push(`[${ci}:v]trim=end_frame=${it.ef - it.sf},setpts=PTS-STARTPTS+${it.sf}/${FPS}/TB,${src}format=yuva420p${fi > 0 ? `,fade=t=in:st=${st.toFixed(4)}:d=${fi.toFixed(3)}:alpha=1` : ''}${fo ? `,fade=t=out:st=${(st + d - fo).toFixed(4)}:d=${fo.toFixed(3)}:alpha=1` : ''}[${c}]`);
      F.push(`[${base}][${c}]overlay=eof_action=pass:repeatlast=0:format=yuv420[${nx}]`);
      base = nx;
    }
  }

  // 1c) uvodni udar (punch): segment osnove se uveca pa slegne (zoompan na 2x radi glatkog pomeranja) + zamucenje koje opada (gblur, bez eha)
  for (const it of items.filter((x) => x.kind === 'punch')) {
    if (base === '0:v') { F.push(`[0:v]${src}format=yuv420p,setsar=1[b0]`); base = 'b0'; }
    const n = it.ef - it.sf, Z = Number(it.fx.zoom) || 1.18, cyr = Number(it.fx.cy ?? 0.4);
    // zoomin: obrnuto, kadar se glatko uveca (ease-out za `ramp` s) ka tacki (cx, cy) i ostane uvecan do kraja efekta
    const zin = it.fx.dir === 'in', cxr = Number(it.fx.cx ?? 0.5), rampS = it.fx.ramp != null ? Number(it.fx.ramp) : 0.3, rampF = Math.max(1, Math.round(rampS * FPS));
    // rampOut: poslednjih `rampOut` s kadar se glatko (smoothstep) vrati na 1x
    const roF = zin ? Math.max(0, Math.round(Number(it.fx.rampOut || 0) * FPS)) : 0;
    const u = `clip((on-${n - 1 - roF})/${roF},0,1)`;
    const back = roF > 0 ? `*(1-pow(${u},2)*(3-2*${u}))` : '';
    // from: pocetno uvecanje (kad kadar pre ovog zuma vec nije na 1x), da nema skoka
    const Z0 = Math.max(1, Number(it.fx.from) || 1);
    const z = zin && rampS > 0 && Z0 > 1 ? `1+(${(Z0 - 1).toFixed(4)}+${(Z - Z0).toFixed(4)}*(1-pow(1-min(on/${rampF},1),3)))${back}` : zin && rampS <= 0 ? `1+${(Z - 1).toFixed(4)}${back}` : zin ? `1+${(Z - 1).toFixed(4)}*(1-pow(1-min(on/${rampF},1),3))${back}` : `1+${(Z - 1).toFixed(4)}*pow(1-min(on/${Math.max(1, n - 1)},1),4)`;
    let zx = zin ? `iw*${cxr}-(iw/zoom*${cxr})` : 'iw/2-(iw/zoom/2)';
    let zy = `ih*${cyr}-(ih/zoom*${cyr})`;
    // track: [[t, cx, cy], ...] (t u sekundama klipa): kadar prati tacku (npr. ruku), centar isecka ide glatko (Catmull-Rom) kroz tacke
    if (zin && Array.isArray(it.fx.track) && it.fx.track.length) {
      const tp = trackPath(it.fx.track, it.sf, n);
      zx = `clip(${tp.x}*iw-iw/zoom/2,0,iw-iw/zoom)`;
      zy = `clip(${tp.y}*ih-ih/zoom/2,0,ih-ih/zoom)`;
    }
    const blur = zin ? '' : `gblur=sigma=${(5 * S).toFixed(1)}:enable='lt(t,0.07)',gblur=sigma=${(2.2 * S).toFixed(1)}:enable='between(t,0.07,0.17)',`;
    const parts = [], A = lbl('pa'), Bm = lbl('pm'), Cc = lbl('pc');
    const tail = it.ef < Math.round(tl.duration * FPS);
    const k = (it.sf > 0 ? 1 : 0) + 1 + (tail ? 1 : 0), outs = Array.from({ length: k }, () => lbl('ps'));
    F.push(k > 1 ? `[${base}]split=${k}${outs.map((o) => `[${o}]`).join('')}` : `[${base}]null[${outs[0]}]`);
    let j = 0;
    if (it.sf > 0) { F.push(`[${outs[j++]}]trim=end_frame=${it.sf},setpts=PTS-STARTPTS[${A}]`); parts.push(A); }
    F.push(`[${outs[j++]}]trim=start_frame=${it.sf}:end_frame=${it.ef},setpts=PTS-STARTPTS,scale=${SW * 2}:${SH * 2}:flags=bicubic,zoompan=z='${z}':d=1:x='${zx}':y='${zy}':s=${SW}x${SH}:fps=${FPS},${blur}format=yuv420p,setsar=1[${Bm}]`);
    parts.push(Bm);
    if (tail) { F.push(`[${outs[j++]}]trim=start_frame=${it.ef},setpts=PTS-STARTPTS[${Cc}]`); parts.push(Cc); }
    const out = lbl('base');
    F.push(`${parts.map((p2) => `[${p2}]`).join('')}concat=n=${parts.length}:v=1:a=0,settb=1/${FPS},setpts=N[${out}]`);
    base = out;
  }

  // 1d) drmanje (shake): kadar uvecan ~4 %, isecanje se pomera po zbiru prigusenih sinusa od svakog beat-a
  for (const it of items.filter((x) => x.kind === 'shake')) {
    if (base === '0:v') { F.push(`[0:v]${src}format=yuv420p,setsar=1[b0]`); base = 'b0'; }
    const st = it.sf / FPS, A = (Number(it.fx.amp) || 16) * S, Z = 1.04;
    const bts = (it.fx._beats || []).filter((b) => b != null).map((b) => st + b);
    const term = (b, f, ph) => `if(gte(t,${b.toFixed(3)}),exp(-(t-${b.toFixed(3)})*11)*sin(2*PI*${f}*(t-${b.toFixed(3)})+${ph}),0)`;
    const X = bts.map((b) => term(b, 13, 0)).join('+') || '0', Y = bts.map((b) => term(b, 9, 1.2)).join('+') || '0';
    const parts = [], k = it.sf > 0 ? 3 : 2, outs = Array.from({ length: k }, () => lbl('ks'));
    F.push(`[${base}]split=${k}${outs.map((o) => `[${o}]`).join('')}`);
    let j = 0;
    if (it.sf > 0) { const a = lbl('ka'); F.push(`[${outs[j++]}]trim=end_frame=${it.sf},setpts=PTS-STARTPTS[${a}]`); parts.push(a); }
    const m = lbl('km'), c = lbl('kc');
    F.push(`[${outs[j++]}]trim=start_frame=${it.sf}:end_frame=${it.ef},setpts=PTS-STARTPTS+${it.sf}/${FPS}/TB,scale=${Math.round(SW * Z / 2) * 2}:${Math.round(SH * Z / 2) * 2}:flags=bicubic,crop=${SW}:${SH}:x='(iw-ow)/2+${A.toFixed(1)}*(${X})':y='(ih-oh)/2+${(A * 0.8).toFixed(1)}*(${Y})',setpts=PTS-STARTPTS,format=yuv420p,setsar=1[${m}]`);
    parts.push(m);
    F.push(`[${outs[j++]}]trim=start_frame=${it.ef},setpts=PTS-STARTPTS[${c}]`); parts.push(c);
    const out = lbl('base');
    F.push(`${parts.map((p2) => `[${p2}]`).join('')}concat=n=${parts.length}:v=1:a=0,settb=1/${FPS},setpts=N[${out}]`);
    base = out;
  }

  // 1e) b-roll: video preko celog kadra; titlovi se vrate preko njega iz izvoza sa titlovima (maska razlike sa cistim izvozom)
  for (const it of items.filter((x) => x.kind === 'broll')) {
    if (base === '0:v') { F.push(`[0:v]${src}format=yuv420p,setsar=1[b0]`); base = 'b0'; }
    const n = it.ef - it.sf, st = it.sf / FPS, d = n / FPS;
    const [fx0, fy0] = it.fx.focus || [0.5, 0.5];
    const fi = Math.min(Number(it.fx.fadeIn) || 0, d / 3), fo = Math.min(Number(it.fx.fadeOut) || 0, d / 3);
    const vi = addInput(['-ss', Number(it.fx.ss || 0).toFixed(3), '-t', (d + 0.6).toFixed(3), '-i', it.srcFile]);
    const bv = lbl('br'), nx = lbl('v');
    // box [x, y, w, h]: mini klip u okviru (krem rub `border` px) umesto preko celog kadra
    const box = Array.isArray(it.fx.box) ? it.fx.box.map((v) => Math.round(Number(v) * S / 2) * 2) : null;
    const bw = box ? box[2] : SW, bh = box ? box[3] : SH, bd = box ? Math.round((Number(it.fx.border ?? 8) * S) / 2) * 2 : 0;
    const pad = box && bd > 0 ? `pad=${bw + 2 * bd}:${bh + 2 * bd}:${bd}:${bd}:color=${C.cream},` : '';
    F.push(`[${vi}:v]fps=${FPS},scale=${Math.round((bw * (Number(it.fx.zoom) || 1)) / 2) * 2}:${Math.round((bh * (Number(it.fx.zoom) || 1)) / 2) * 2}:force_original_aspect_ratio=increase:flags=bicubic,crop=${bw}:${bh}:x='(iw-ow)*${fx0}':y='(ih-oh)*${fy0}',${pad}setsar=1,tpad=stop_mode=clone:stop=${n},trim=end_frame=${n},setpts=PTS-STARTPTS+${it.sf}/${FPS}/TB,format=yuva420p${fi > 0 ? `,fade=t=in:st=${st.toFixed(4)}:d=${fi.toFixed(3)}:alpha=1` : ''}${fo > 0 ? `,fade=t=out:st=${(st + d - fo).toFixed(4)}:d=${fo.toFixed(3)}:alpha=1` : ''}[${bv}]`);
    F.push(`[${base}][${bv}]overlay=${box ? `x=${box[0] - bd}:y=${box[1] - bd}:` : ''}eof_action=pass:repeatlast=0:format=yuv420[${nx}]`);
    base = nx;
    if (!box && it.fx.keepCaptions !== false && project.clean && it.zone) {
      const zy = Math.max(0, Math.floor(((it.zone.y0 - 24) * S) / 2) * 2), zh = Math.min(SH - zy, Math.ceil(((it.zone.y1 - it.zone.y0 + 48) * S) / 2) * 2);
      const ai = addInput(['-ss', st.toFixed(4), '-t', (d + 0.1).toFixed(4), '-i', project.input]);
      const ci = addInput(['-ss', st.toFixed(4), '-t', (d + 0.1).toFixed(4), '-i', project.clean]);
      const a1 = lbl('ca'), a2 = lbl('ca'), c1 = lbl('cc'), m = lbl('cm'), a3 = lbl('cy'), ov = lbl('co'), nx2 = lbl('v');
      const cut = `trim=end_frame=${n},setpts=PTS-STARTPTS,${src}crop=${SW}:${zh}:0:${zy}`;
      const mix = 'colorchannelmixer=rr=.4:rg=.4:rb=.4:gr=.4:gg=.4:gb=.4:br=.4:bg=.4:bb=.4';
      F.push(`[${ai}:v]${cut},format=gbrp,split[${a1}][${a2}]`);
      F.push(`[${ci}:v]${cut},format=gbrp[${c1}]`);
      F.push(`[${a1}][${c1}]blend=all_mode=difference,${mix},format=gray,lut=y='if(gt(val,16),255,0)',erosion,dilation,dilation,dilation,dilation,erosion,erosion,gblur=sigma=${(1 * S).toFixed(2)}[${m}]`);
      F.push(`[${a2}]format=yuva420p[${a3}]`);
      F.push(`[${a3}][${m}]alphamerge,setpts=PTS-STARTPTS+${it.sf}/${FPS}/TB[${ov}]`);
      F.push(`[${base}][${ov}]overlay=x=0:y=${zy}:eof_action=pass:repeatlast=0:format=yuv420[${nx2}]`);
      base = nx2;
    }
  }

  // 2) slojevi preko slike
  if (base === '0:v' && S < 1) { F.push(`[0:v]${src}format=yuv420p,setsar=1[b0]`); base = 'b0'; }
  let cur = base;
  for (const it of items.filter((x) => x.kind === 'overlay')) {
    const frames = it.ef - it.sf, d = frames / FPS;
    const region = regionOf(it.built.boxes);
    const seq = await renderSequence({ cacheDir: project.cacheDir, key: ['ov', it.name, it.fx, frames, it.built.posY ?? null, it.fx._itemTimes ?? null], frames, frameFn: (t) => it.built.frame(t, d), scale: S, region });
    const ii = addInput(seq.input);
    const o = lbl('o'), nx = lbl('v');
    F.push(`[${ii}:v]${RGB2YUV},format=yuva420p,setpts=PTS-STARTPTS+${it.sf}/${FPS}/TB[${o}]`);
    F.push(`[${cur}][${o}]overlay=x=${Math.round(region.x * S)}:y=${Math.round(region.y * S)}:eof_action=pass:repeatlast=0:format=yuv420[${nx}]`);
    cur = nx;
  }

  // 3) endcard: dodaje vreme na kraj
  const app = items.find((x) => x.kind === 'append');
  let total = tl.duration;
  if (app) {
    const frames = app.ef - app.sf, d = frames / FPS;
    const seq = await renderSequence({ cacheDir: project.cacheDir, key: ['app', app.name, app.fx, frames], frames, frameFn: (t) => app.built.frame(t, d), scale: S, region: FULL });
    const ii = addInput(seq.input);
    const e = lbl('e'), m = lbl('m'), nx = lbl('v');
    F.push(`[${ii}:v]${RGB2YUV},format=yuv420p,trim=end_frame=${frames},setpts=PTS-STARTPTS,setsar=1[${e}]`);
    F.push(`[${cur}]format=yuv420p,setsar=1[${m}]`);
    F.push(`[${m}][${e}]concat=n=2:v=1:a=0[${nx}]`);
    cur = nx;
    total += d;
  }
  if (cur === '0:v') { F.push(`[0:v]null[vout]`); } else { F.push(`[${cur}]null[vout]`); }

  // 4) zvuk: original + zvucni efekti; endcard dopunjuje tisinom
  const sfx = items.filter((x) => x.kind === 'audio');
  const music = items.filter((x) => x.kind === 'music');
  const hasAudio = !!project.info.audio;
  let audioArgs;
  if (hasAudio && !project.audioFile && !sfx.length && !music.length && !app && mode === 'final' && ['aac', 'mp3'].includes(project.info.audio.codec)) {
    audioArgs = ['-map', '0:a', '-c:a', 'copy'];
  } else if (hasAudio || sfx.length || music.length) {
    const parts = [];
    const ducks = music.filter((m) => Number(m.fx.duck) > 0).length;
    // mute: utisan govor ispod zvuka sa "mute": true (npr. bip preko psovke)
    const mutes = sfx.filter((x) => x.fx.mute).map((x) => `,volume=enable='between(t,${x.start.toFixed(3)},${x.end.toFixed(3)})':volume=0`).join('');
    const srcA = project.audioFile ? `${addInput(['-i', project.audioFile])}:a` : '0:a';
    if (hasAudio) { F.push(`[${srcA}]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo${mutes}${ducks ? `,asplit=${ducks + 1}[a0]${Array.from({ length: ducks }, (_, i) => `[key${i}]`).join('')}` : '[a0]'}`); parts.push('a0'); }
    else { F.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${tl.duration.toFixed(3)}[a0]`); parts.push('a0'); }
    for (const s of sfx) {
      const file = s.fx.gen ? generate(s.fx.gen, s.fx.opts || {}) : project.resolveSrc(s.fx.src);
      const ii = addInput(['-i', file]);
      const o = lbl('sx');
      const ms = Math.round(s.start * 1000);
      F.push(`[${ii}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,${s.fx.trim ? `atrim=duration=${s.fx.trim},afade=t=out:st=${Math.max(0, s.fx.trim - 0.08)}:d=0.08,` : ''}volume=${Number(s.fx.vol)}dB,adelay=${ms}:all=1[${o}]`);
      parts.push(o);
    }
    // pozadinska muzika: petlja, deo klipa, fade, utisavanje dok se prica (sidechain na govor)
    let dk = 0;
    for (const m of music) {
      const file = project.resolveSrc(m.fx.src);
      const ii = addInput(['-stream_loop', '-1', '-ss', String(m.fx.start || 0), '-i', file]);
      const st = m.start || 0, en = m.end ?? total, len = en - st;
      const o = lbl('mu');
      let ch = `[${ii}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=duration=${len.toFixed(3)},asetpts=PTS-STARTPTS,volume=${Number(m.fx.vol)}dB,afade=t=in:d=${m.fx.fadeIn},afade=t=out:st=${Math.max(0, len - m.fx.fadeOut).toFixed(3)}:d=${m.fx.fadeOut}${st > 0 ? `,adelay=${Math.round(st * 1000)}:all=1` : ''}`;
      if (Number(m.fx.duck) > 0 && hasAudio) {
        F.push(`${ch}[${o}pre]`);
        const ratio = (2 + 8 * Number(m.fx.duck)).toFixed(1);
        F.push(`[${o}pre][key${dk++}]sidechaincompress=threshold=0.015:ratio=${ratio}:attack=30:release=450:makeup=1[${o}]`);
      } else F.push(`${ch}[${o}]`);
      parts.push(o);
    }
    let a = parts[0];
    if (parts.length > 1) { F.push(`${parts.map((p) => `[${p}]`).join('')}amix=inputs=${parts.length}:duration=first:normalize=0,alimiter=limit=0.97:level=false[amx]`); a = 'amx'; }
    F.push(`[${a}]apad=whole_dur=${total.toFixed(3)},atrim=duration=${total.toFixed(3)}[aout]`);
    audioArgs = mode === 'master' ? ['-map', '[aout]', '-c:a', 'pcm_s24le', '-ar', '48000'] : ['-map', '[aout]', '-c:a', 'aac', '-b:a', mode === 'draft' ? '128k' : '320k', '-ar', '48000'];
  } else audioArgs = ['-an'];

  if (process.env.RKV_DEBUG) console.log(`[slojevi ${Date.now() - T0} ms]`);
  const graphFile = path.join(project.cacheDir, `graph-${mode}.txt`);
  writeFileSync(graphFile, F.join(';\n'));
  const venc = mode === 'draft'
    ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p']
    : mode === 'master' ? ['-c:v', 'libx264', '-preset', 'fast', '-crf', '5', '-pix_fmt', 'yuv420p', '-g', String(FPS)]   // medjufajl za „export“
    : ['-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-tune', 'film', '-g', String(FPS * 2), '-keyint_min', String(FPS * 2)];
  const args = [
    '-y', ...inputs.flat(),
    '-/filter_complex', graphFile,
    '-map', '[vout]', ...audioArgs,
    ...venc,
    '-r', String(FPS), '-fps_mode', 'cfr',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    ...(window ? ['-ss', window[0].toFixed(3), '-to', window[1].toFixed(3)] : []),
    '-movflags', '+faststart', outFile,
  ];
  return { args, total, graphFile };
}

export async function renderGraph(project, tl, opts) {
  const { args, total } = await buildGraph(project, tl, opts);
  closePool();
  await runFfmpeg(args, { duration: opts.window ? opts.window[1] - opts.window[0] : total, label: opts.mode === 'draft' ? 'nacrt' : 'render', logFile: path.join(project.cacheDir, `ffmpeg-${opts.mode}.log`) });
  return total;
}
export { W, H };

// putanja za zoomin `track`: Catmull-Rom kroz tacke [t, x, y] (t u s klipa), uzorak na svaka 2 frejma,
// izraz za zoompan je zbir linearnih delova po `on` (frejm u segmentu, od 0)
function trackPath(track, sf, n) {
  const pts = track.map(([t, x, y]) => ({ f: Math.round(Number(t) * FPS) - sf, x: Number(x), y: Number(y) })).sort((a, b) => a.f - b.f);
  // nepomicna tacka (govornik van sredine kadra): konstanta; dug zbir po frejmovima bi oborio zoompan
  if (pts.every((q) => q.x === pts[0].x && q.y === pts[0].y)) return { x: pts[0].x.toFixed(4), y: pts[0].y.toFixed(4) };
  const at = (f) => {
    if (pts.length === 1 || f <= pts[0].f) return [pts[0].x, pts[0].y];
    const L = pts[pts.length - 1];
    if (f >= L.f) return [L.x, L.y];
    let i = 0;
    while (pts[i + 1].f < f) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const u = (f - p1.f) / (p2.f - p1.f), u2 = u * u, u3 = u2 * u;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
    return [cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y)];
  };
  const STEP = 2, xs = [], ys = [];
  // pre prve i posle poslednje tacke kadar miruje: konstanta, da izraz ostane kratak
  const f0 = Math.max(0, pts[0].f), f1 = Math.min(n, pts[pts.length - 1].f);
  if (f0 > 0) { xs.push(`lt(on,${f0})*${at(0)[0].toFixed(4)}`); ys.push(`lt(on,${f0})*${at(0)[1].toFixed(4)}`); }
  if (f1 < n) { const L = at(n); xs.push(`gte(on,${f1})*${L[0].toFixed(4)}`); ys.push(`gte(on,${f1})*${L[1].toFixed(4)}`); }
  for (let a = f0; a < f1; a += STEP) {
    const b = Math.min(a + STEP, f1), [xa, ya] = at(a), [xb, yb] = at(b);
    const seg = (va, vb) => `between(on,${a},${b - (b < n ? 0.001 : 0)})*(${va.toFixed(4)}+${(vb - va).toFixed(5)}*(on-${a})/${b - a})`;
    xs.push(seg(xa, xb)); ys.push(seg(ya, yb));
  }
  return { x: `(${xs.join('+')})`, y: `(${ys.join('+')})` };
}
