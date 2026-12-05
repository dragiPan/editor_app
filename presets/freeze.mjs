// Freeze: zamrzava sliku dok zvuk ide dalje (trajanje se ne menja). Preko nje dodaj title/keyword/spotlight sa istim sidrom.
export default {
  name: 'freeze',
  kind: 'freeze',
  doc: 'Zamrzava sliku na "at" za "dur" sekundi, zvuk ide dalje. Postavljaj u pauzu govora (zamrzava se i upeceni titl).',
  params: { dur: 's (podrazumevano 1,5)' },
  defaults: { dur: 1.5 },
};
