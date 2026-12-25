// Zum na lice (npr. završna rečenica „Rekao sam svoje“): kadar se glatko uveća ka tački (cx, cy) za `ramp` s
// i ostane uvećan do kraja efekta (ili do kraja klipa). Menja osnovni video, trajanje se ne menja.
export default {
  name: 'zoomin',
  kind: 'punch',
  doc: 'Zum na lice: kadar se glatko uveca (ease-out) ka tacki (cx, cy) i ostane uvecan do kraja efekta.',
  params: {
    zoom: 'krajnje uvecanje (podrazumevano 1,35)', ramp: 's uvecavanja (podrazumevano 0,3; 0 = odmah uvecano, kao rez na krupni kadar)',
    cx: 'tacka uvecanja po sirini, 0-1 (podrazumevano 0,5; uzmi centar lica iz analyze)', cy: 'tacka uvecanja po visini, 0-1 (podrazumevano 0,45)',
    track: 'pracenje tacke: [[t, cx, cy], ...] (t u s klipa, cx/cy 0-1); kadar ide za tackom (npr. ruka), glatko kroz tacke; cx/cy se tada ne koriste',
    from: 'pocetno uvecanje (podrazumevano 1), kad se nastavlja na prethodni zum',
    rampOut: 's glatkog vracanja na ceo kadar na kraju efekta (podrazumevano 0 = ostaje uvecan, pa rez nazad)',
    dur: 's (ili until)',
  },
  defaults: { dir: 'in', zoom: 1.35, ramp: 0.3, cx: 0.5, cy: 0.45, rampOut: 0, clean: false, dur: 1.5 },
};
