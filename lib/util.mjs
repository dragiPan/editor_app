// Zajednicke pomocne funkcije: pokretanje ffmpeg-a, putanje, hes, format vremena.
import { spawnSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './brand.mjs';

export { ROOT };
export const W = 1080, H = 1920, FPS = 30;

export const SAFE = { x0: 72, x1: 948, y0: 220, y1: 1500 };      // sigurna zona za tekst (spec 3.1)
export const GRID = { y0: 240, y1: 1680 };                          // zona prikaza na mrezi profila

export function ensureDir(d) { mkdirSync(d, { recursive: true }); return d; }
export const hash = (v) => createHash('sha1').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, 12);
export const readJson = (f) => JSON.parse(readFileSync(f, 'utf8').replace(/^﻿/, ''));
export const writeJson = (f, v) => { ensureDir(path.dirname(f)); writeFileSync(f, JSON.stringify(v, null, 2)); };
export const fwd = (p) => p.replace(/\\/g, '/');

/** Sekunde -> "mm:ss.s" */
export function fmtT(t) {
  if (t == null || !isFinite(t)) return '  —   ';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}
export const fmtNum = (x, d = 2) => x.toFixed(d).replace('.', ',');

/** Sinhrono pokretanje (ffprobe, kratke ffmpeg komande). Vraca stdout; baca gresku sa kratkim stderr-om. */
export function run(cmd, args, { allowFail = false } = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true });
  if (r.error) throw r.error;
  if (r.status !== 0 && !allowFail) {
    const err = (r.stderr || '').trim().split('\n').slice(-12).join('\n');
    throw new Error(`${cmd} nije uspeo (${r.status}):\n${err}`);
  }
  return { out: r.stdout || '', err: r.stderr || '', status: r.status };
}

/** Dugi ffmpeg (render): stderr ide u fajl, na ekran samo napredak u procentima. */
export function runFfmpeg(args, { duration, label = 'render', logFile } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-nostats', '-progress', 'pipe:1', ...args], { windowsHide: true });
    let errBuf = '';
    let last = -1;
    p.stdout.on('data', (d) => {
      const m = String(d).match(/out_time_us=(\d+)/g);
      if (m && duration) {
        const us = Number(m[m.length - 1].split('=')[1]);
        const pct = Math.min(100, Math.floor((us / 1e6 / duration) * 100));
        if (pct >= last + 10) { last = pct - (pct % 10); process.stdout.write(`  ${label}: ${last}%\r`); }
      }
    });
    p.stderr.on('data', (d) => { errBuf += d; if (errBuf.length > 2e6) errBuf = errBuf.slice(-1e6); });
    p.on('close', (code) => {
      if (logFile) writeFileSync(logFile, errBuf);
      process.stdout.write(' '.repeat(30) + '\r');
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg (${label}) nije uspeo (${code}):\n` + errBuf.trim().split('\n').filter((l) => !/^\s*(frame|fps|stream_|bitrate|total_size|out_time|dup_|drop_|speed|progress)=/.test(l)).slice(-15).join('\n')));
    });
  });
}

/** ffprobe: osnovni podaci o videu i zvuku. */
export function probe(file) {
  const { out } = run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]);
  const j = JSON.parse(out);
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  if (!v) throw new Error(`Nema video toka u ${file}`);
  const [n, d] = (v.avg_frame_rate !== '0/0' ? v.avg_frame_rate : v.r_frame_rate).split('/').map(Number);
  return {
    width: v.width, height: v.height, fps: n / (d || 1), pixFmt: v.pix_fmt, codec: v.codec_name,
    colorSpace: v.color_space, colorTransfer: v.color_transfer, colorPrimaries: v.color_primaries, colorRange: v.color_range,
    duration: Number(j.format.duration || v.duration), bitRate: Number(j.format.bit_rate || 0),
    frames: Number(v.nb_frames || 0) || null,
    audio: a ? { codec: a.codec_name, rate: Number(a.sample_rate), channels: a.channels } : null,
    size: Number(j.format.size || 0),
  };
}

export const exists = existsSync;
export const rel = (...p) => path.join(ROOT, ...p);
