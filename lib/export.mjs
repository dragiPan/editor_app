// Verzije za objavu po platformi, iz mastera skoro bez gubitka (ne iz vec kompresovanog izlaza).
// Instagram (developers.facebook.com, IG User Media, Reels; procitano 24. 12. 2026): H.264/HEVC, closed GOP, 4:2:0, VBR <= 25 Mbps,
//   AAC 128 kbps <= 48 kHz, moov na pocetku, bez edit lista, <= 300 MB, 23-60 fps.
// TikTok (developers.tiktok.com, media requirements): MP4 + H.264 preporuceno, 23-60 fps, <= 4 GB; bitrate nije propisan.
import path from 'node:path';
import { statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { FPS } from './util.mjs';

// Instagram: 20 Mbps + bafer 5 Mb, da ni u jednoj sekundi ne predje 25 Mbps (sa 24/24 je skakao na 29)
export const PLATFORMS = {
  Instagram: { crf: 13, maxrate: 20, buf: 5, audio: '128k', maxMB: 300 },
  TikTok: { crf: 11, maxrate: 35, buf: 35, audio: '320k', maxMB: 4096 },
};

const ff = (cmd, args) => new Promise((res, rej) => {
  const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let o = '', e = '';
  p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; });
  p.on('close', (c) => (c === 0 ? res(o + e) : rej(new Error(`export: ${e.slice(-800)}`))));
});

export async function exportVariants(master, outDir, name, only = null) {
  return Promise.all(Object.entries(PLATFORMS).filter(([k]) => !only || k === only).map(async ([pf, v]) => {
    const out = path.join(outDir, `${name} - ${pf}.mp4`);
    // bez edit liste plejer ne preskace AAC uvod (1024 uzorka), pa se toliko skrati pocetak zvuka da ostane sinhron
    await ff('ffmpeg', ['-v', 'error', '-y', '-i', master, '-map', '0:v:0', '-map', '0:a:0', '-map_metadata', '-1',
      '-c:v', 'libx264', '-preset', 'slow', '-tune', 'film', '-profile:v', 'high', '-level', '4.2', '-refs', '4', '-pix_fmt', 'yuv420p',
      '-crf', String(v.crf), '-maxrate', `${v.maxrate}M`, '-bufsize', `${v.buf}M`, '-g', String(FPS), '-flags', '+cgop',
      '-r', String(FPS), '-fps_mode', 'cfr', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-af', 'atrim=start_sample=1024,asetpts=PTS-STARTPTS,apad=pad_len=1024', '-c:a', 'aac', '-b:a', v.audio, '-ar', '48000', '-ac', '2',
      '-use_editlist', '0', '-movflags', '+faststart+negative_cts_offsets', out]);
    const log = await ff('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-i', master, '-lavfi', '[0:v]settb=1/30,setpts=N[a];[1:v]settb=1/30,setpts=N[b];[a][b]ssim', '-f', 'null', '-']);
    const mb = statSync(out).size / 1e6;
    if (mb > v.maxMB) throw new Error(`export: ${pf} ${mb.toFixed(0)} MB prelazi granicu ${v.maxMB} MB`);
    return { pf, out, mb, ssim: Number(log.match(/All:([\d.]+)/)?.[1]) };
  }));
}
