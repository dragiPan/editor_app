// Tranzicije preko ffmpeg xfade, na mestu reza, bez promene trajanja (spec 4.2).
// Prva polovina: A ide, B zamrznut na prvom kadru; druga: A zamrznut na poslednjem, B ide.

const mk = (name, doc, xfade, frames, extra = {}) => ({
  name, kind: 'xfade', cut: true, doc,
  params: { frames: `trajanje u frejmovima (podrazumevano ${frames})`, ...(extra.dir ? { dir: 'left | right | up | down' } : {}) },
  defaults: { frames, ...(extra.dir ? { dir: 'left' } : {}) },
  xfade: (fx) => (typeof xfade === 'function' ? xfade(fx) : xfade),
});

export default [
  mk('crossfade', 'Meko pretapanje (8-12 fr).', 'fade', 10),
  mk('push', 'Novi kadar gura stari (10-14 fr).', (fx) => `slide${fx.dir || 'left'}`, 12, { dir: true }),
  mk('slide', 'Novi kadar klizi preko starog (10-14 fr).', (fx) => `cover${fx.dir || 'left'}`, 12, { dir: true }),
  mk('zoom', 'Mekano uvecanje u stari kadar i izlaz u novi (10-14 fr).', 'zoomin', 12),
  mk('whip', 'Brzi pan sa zamucenjem; najvise 1 po klipu (6-10 fr).', 'hblur', 8),
];
