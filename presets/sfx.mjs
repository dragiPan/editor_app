// Zvucni efekat na sidro: fajl iz biblioteke (asset sfx) ili generisan zvuk (lib/sfxgen.mjs).
export default {
  name: 'sfx',
  kind: 'audio',
  doc: 'Zvucni efekat na rec/rez: "src" (fajl, npr. assets/zvuk/whoosh-1.mp3) ili "gen" (generisan: whoosh, riser, pop, click, ding, impact, tick, shimmer). Mesa se ispod govora.',
  params: {
    src: 'putanja zvuka (relativno na klip ili koren)',
    gen: 'ime generatora (vidi: node rkv.mjs sfx-gen) — umesto src',
    opts: 'parametri generatora, npr. { "dur": 0.6, "pitch": 1.2, "dir": "down" }',
    vol: 'jacina u dB u odnosu na fajl (podrazumevano -10)',
    offset: 'pomeraj u s (npr. -0.2 da whoosh pocne pre reza)',
    align: 'peak = najglasniji deo zvuka pada tacno na sidro (za whoosh na rez, udarac na rec)',
    trim: 'najvise s zvuka (opciono)',
  },
  defaults: { vol: -10 },
};
