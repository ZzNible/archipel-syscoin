// The cut of the film. Times in seconds of the film; every cut falls on a whole second, on the beat.
const S = [ // id, seconds, second of the shot where it starts
  ['s01pearl', 5], ['s02mission', 4], ['s03a', 1], ['s03b', 1], ['s03c', 1], ['s04play', 4], ['s05signed', 2], ['s06mined', 4], ['s07written', 4], ['s08erased', 4], ['s09three', 4], ['s10locked', 4], ['s11comet', 6], ['s12end', 6],
];
export default { fps: 30, shots: S.map(([id, sec, from = 0]) => ({ id, sec, in: from, finger: id === 's04play' })), items: [
  { kind: 'title', at: 'ink', t0: 0, t1: 2.66, now: true, fr: ['Archipel\nSyscoin', 'Un jeu pour comprendre Syscoin'], en: ['Syscoin\nArchipelago', 'A game that explains Syscoin'] },
  { kind: 'cap', t0: 2.6, t1: 4.95, fr: 'Cette perle est un paiement.', en: 'This pearl is a payment.' },
  { kind: 'cap', t0: 5.15, t1: 8.9, fr: 'Ta mission : que personne\nne puisse l’effacer.', en: 'Your mission: make sure\nnobody can erase it.' },
  { kind: 'cap', t0: 9.1, t1: 11.97, fr: 'Huit îles,\nune perle à protéger.', en: 'Eight islands,\none pearl to protect.' },
  { kind: 'cap', t0: 12.1, t1: 15.7, fr: 'À toi de jouer :\nsigne, mine, verrouille.', en: 'Your move:\nsign, mine, lock.' },
  { kind: 'word', t0: 16.07, t1: 17.95, fr: 'Signé.', en: 'Signed.' },
  { kind: 'label', mark: 'btc', t0: 18.1, t1: 21.95, fr: 'Bitcoin', en: 'Bitcoin' }, { kind: 'label', mark: 'sys', t0: 18.2, t1: 21.95, fr: 'Syscoin', en: 'Syscoin' },
  { kind: 'word', t0: 19.0, t1: 21.95, fr: 'Miné,\nd’un seul coup avec Bitcoin.', en: 'Mined,\ntogether with Bitcoin.' },
  { kind: 'cap', t0: 22.1, t1: 25.9, fr: 'Inscrit dans Syscoin,\nun livre de comptes\ncopié partout.', en: 'Written into Syscoin,\nan account book\ncopied worldwide.' },
  { kind: 'cap', t0: 26.3, t1: 29.9, fr: 'Un tricheur assez puissant\npeut encore l’effacer.', en: 'A powerful enough cheater\ncan still erase it.' },
  { kind: 'cap', t0: 30.15, t1: 33.9, fr: 'Sauf si trois phares\nle verrouillent.', en: 'Unless three lighthouses\nlock it.' },
  { kind: 'word', t0: 35.0, t1: 37.95, fr: '_Verrouillé._', en: '_Locked._' },
  { kind: 'cap', t0: 38.2, t1: 41.5, fr: 'Plus personne\nne peut l’effacer.', en: 'Now nobody\ncan erase it.' },
  { kind: 'card', t0: 44.15, t1: 50, stay: true, fr: ['Archipel\nSyscoin', 'Gratuit, dans ton navigateur', 'zznible.github.io/archipel-syscoin', 'Téléphone ou ordinateur<br>Projet communautaire, non officiel'], en: ['Syscoin\nArchipelago', 'Free, in your browser', 'zznible.github.io/archipel-syscoin', 'Phone or computer<br>Unofficial community project'] },
] };
