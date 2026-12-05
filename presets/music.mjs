// Pozadinska muzika: tiho ispod govora, automatski se spusti dok vlasnik prica (sidechain), meki ulaz i izlaz.
export default {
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
