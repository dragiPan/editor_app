// Pozadinska muzika: tiho ispod govora, automatski se spusti dok vlasnik prica (sidechain), meki ulaz i izlaz.
const music = {
  name: 'music',
  kind: 'music',
  doc: 'Pozadinska muzika (fajl iz assets/zvuk): petlja do kraja klipa, tiho ispod govora, automatsko utisavanje dok se prica (duck), fade in/out.',
  params: {
    src: 'muzika (npr. assets/zvuk/muzika-beautiful-motivate-ambient.mp3) (obavezno)',
    vol: 'jacina u dB (podrazumevano -22; muzika masterovana na ~-7 LUFS)',
    duck: 'koliko se spusti dok se prica: 0 (iskljuceno) do 1 (podrazumevano 0,8)',
    start: 'od kog s u pesmi (podrazumevano 0)', fadeIn: 's (podrazumevano 1,5)', fadeOut: 's (podrazumevano 2,5)',
    at: 'od kog trenutka klipa (podrazumevano pocetak)', until: 'do kog (podrazumevano kraj)',
  },
  defaults: { vol: -22, duck: 0.8, start: 0, fadeIn: 1.5, fadeOut: 2.5 },
};

// Standardna pozadinska muzika vlasnika (odluka 17. 12. 2026): ide u svaki klip osim kad vlasnik izricito kaze da je ne zeli.
// assets/zvuk/pozadina.mp3 je vec utisana (Sutekimeppou -21,6 dB = -32,7 LUFS), pa se jacina ne dira:
// uz glas na -14 LUFS („audio“ u edit.json) odnos je isti kao -25 dB u vlasnikovom DaVinciju.
// Jedino sto se bira po klipu je „at“: prva rec posle uvoda (hook od 2 do 5 s), odakle muzika ulazi sa fade in.
const bgmusic = {
  name: 'bgmusic',
  kind: 'music',
  doc: 'Standardna pozadinska muzika (assets/zvuk/pozadina.mp3, vec utisana; glas treba da bude -14 LUFS preko „audio“). Ulazi sa fade in posle uvoda: "at" = prva rec posle hooka.',
  params: {
    at: 'prva rec posle uvoda (obavezno, npr. { "quote": "DOLAZE PROSLAVE" })',
    until: 'do kog (podrazumevano kraj)',
    vol: 'korekcija u dB (podrazumevano 0; ne menjati bez razloga)',
    fadeIn: 's (podrazumevano 1,5)', fadeOut: 's (podrazumevano 2)', start: 'od kog s u pesmi (podrazumevano 0)',
  },
  defaults: { src: 'assets/zvuk/pozadina.mp3', vol: 0, duck: 0, start: 0, fadeIn: 1.5, fadeOut: 2 },
};

export default [music, bgmusic];
