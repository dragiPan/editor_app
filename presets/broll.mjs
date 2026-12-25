// B-roll: drugi video preko celog kadra (ispuni 9:16, isecanje po focus), npr. kad se nabrajaju namirnice.
// Titlovi ostaju: pikseli titlova se vrate preko b-rolla iz izvoza sa titlovima (maska = razlika izvoza sa i bez titlova
// u zoni titlova, zatvorena i omeksana). Bez „clean“ izvoza titlovi se ne mogu sacuvati (upozorenje).
export default {
  name: 'broll',
  kind: 'broll',
  doc: 'Video preko celog kadra (ispuni 9:16) sa zadrzanim titlovima iz izvoza (keepCaptions). Za nabrajanje: vise b-rollova jedan za drugim, svaki na svoju rec.',
  params: {
    src: 'video (obavezno), npr. assets/broll/ovsene.mp4', ss: 's od kog mesta u b-rollu (podrazumevano 0)',
    focus: '[fx, fy] 0-1: deo videa koji ostaje u kadru (podrazumevano [0.5, 0.5])',
    zoom: 'uvecanje sadrzaja unutar okvira, 1 = ispuni okvir (podrazumevano 1); isecanje po focus',
    fadeIn: 's pretapanja na ulazu (0 = rez; podrazumevano 0.12)', fadeOut: 's pretapanja na izlazu (podrazumevano 0.12)',
    keepCaptions: 'true = titlovi ostaju preko b-rolla (podrazumevano)', dur: 's',
  },
  defaults: { ss: 0, focus: [0.5, 0.5], fadeIn: 0.12, fadeOut: 0.12, keepCaptions: true, dur: 1.2 },
};
