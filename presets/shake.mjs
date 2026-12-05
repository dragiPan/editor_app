// Drmanje kadra u ritmu (npr. zalogaji „om om om“): na svaki beat kratak trzaj koji brzo zamre + blag „zalogaj“ zumom.
// Menja osnovni video samo u [at, at+dur]; kadar je uvecan ~4 % da ivice ne udju u sliku. Titlovi se drmaju sa kadrom.
export default {
  name: 'shake',
  kind: 'shake',
  doc: 'Drmanje kadra na beats (zalogaji, udarci): trzaj koji zamre za ~0,25 s. amp = px pomeraja.',
  params: { beats: 'sidra trzaja (obavezno)', amp: 'pomeraj u px (podrazumevano 16)', dur: 's' },
  defaults: { amp: 16, dur: 1.5 },
};
