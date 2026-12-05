// Radnik za paralelno renderovanje SVG -> PNG (worker_threads); vraca PNG bajtove.
// Jedan SVG: obican render. Vise SVG-ova (podfrejmovi istog frejma): prosek premultipliciranih piksela = zamucenje u pokretu
// kao kod kamere sa zatvaracem (180°), pa se PNG kodira ovde (zlib).
import { parentPort } from 'node:worker_threads';
import { deflateSync, crc32 } from 'node:zlib';
import { renderPng } from './render.mjs';

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy ? rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4) : raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]);
}
function averaged(svgs) {
  let w = 0, h = 0, acc = null;
  for (const svg of svgs) {
    const img = renderPng(svg);
    const px = img.pixels;
    if (!acc) { w = img.width; h = img.height; acc = new Uint32Array(px.length); }
    for (let i = 0; i < px.length; i++) acc[i] += px[i];
  }
  const n = svgs.length, out = new Uint8Array(acc.length);
  for (let i = 0; i < acc.length; i += 4) {
    const a = acc[i + 3] / n;
    if (a < 0.5) continue;                                    // providno
    const k = 255 / a;                                        // premultiplicirano -> obicno (PNG)
    out[i] = Math.min(255, Math.round((acc[i] / n) * k));
    out[i + 1] = Math.min(255, Math.round((acc[i + 1] / n) * k));
    out[i + 2] = Math.min(255, Math.round((acc[i + 2] / n) * k));
    out[i + 3] = Math.round(a);
  }
  return encodePng(w, h, out);
}

parentPort.on('message', ({ id, svg, svgs }) => {
  try {
    const png = svgs && svgs.length > 1 ? averaged(svgs) : renderPng(svgs ? svgs[0] : svg).asPng();
    const u8 = new Uint8Array(png.length); u8.set(png);
    parentPort.postMessage({ id, buf: u8 }, [u8.buffer]);
  } catch (e) { parentPort.postMessage({ id, err: e.message }); }
});
