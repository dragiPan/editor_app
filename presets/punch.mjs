// Uvodni „punch“ (hook u prvoj sekundi): kadar krene uvecan i zamucen u pokretu, pa brzo slegne na normalan kadar.
// Menja osnovni video samo u [at, at+dur] (trajanje se ne menja). Ispod ide cist snimak (titlovi se vrate kad kadar legne).
export default {
  name: 'punch',
  kind: 'punch',
  doc: 'Uvodni udar: kadar krene uvecan (zoom) sa zamucenjem u pokretu i za ~0,45 s slegne na normalan kadar (ease-out). Za hook na pocetku; ispod cist snimak.',
  params: { zoom: 'pocetno uvecanje (podrazumevano 1,18)', dur: 's (podrazumevano 0,45)', cy: 'tacka uvecanja po visini, 0-1 (podrazumevano 0,4: lice)', clean: 'false = ostavi titlove (podrazumevano cist snimak)' },
  defaults: { zoom: 1.18, dur: 0.45, cy: 0.4 },
};
