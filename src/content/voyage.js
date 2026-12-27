// What is said at sea: the three sentences before the first departure, then the name and the thread of each act.
export const TALE = {
  fr: [
    'Cette nuit, une comète passe. Une heure au télescope d’Astra coûte **80 SYS**, la monnaie de Syscoin.',
    '**Syscoin** est un livre de comptes copié dans le monde entier. Il n’est à personne, chacun peut le vérifier.',
    'Voici notre paiement : une **perle dorée**. Si on peut l’effacer, Astra n’ouvre pas : elle perdrait l’argent.',
  ],
  en: [
    'A comet passes tonight. One hour at Astra’s telescope costs **80 SYS**, Syscoin’s currency.',
    '**Syscoin** is one big account book, copied all over the world. Nobody owns it, and anyone can check it.',
    'Our payment is this **golden pearl**. If anyone can erase it, Astra won’t open up: she’d lose the money.',
  ],
};
export const ACTS = [
  { isles: ['forge', 'fourches', 'phares'],
    fr: { name: 'Le paiement', line: 'D’abord, un paiement d’entraînement. Suis la perle, et regarde ce qui la protège. Le vrai part ce soir.', end: 'Paiement d’entraînement signé, miné, verrouillé. En trois îles, tu connais déjà l’essentiel.' },
    en: { name: 'The payment', line: 'First, a practice payment. Follow the pearl and see what protects it. The real one leaves tonight.', end: 'Practice payment signed, mined, locked. Three islands in, you already know the essentials.' }, },
  { isles: ['jumeaux', 'genesis'],
    fr: { name: 'La machine', line: 'Derrière notre paiement, il y a toute une machine. Allons voir comment elle tourne.', end: 'Core et NEVM tournent aujourd’hui. zkSYS, lui, est encore sur un réseau d’essai.' },
    en: { name: 'The machine', line: 'There is a whole machine behind our payment. Let’s see how it runs.', end: 'Core and NEVM run today. zkSYS is still on a test network.' }, },
  { isles: ['ancre', 'pali'],
    fr: { name: 'Demain', line: 'Ici, presque tout se prépare encore. Aucune date n’est fixée.', end: 'L’entraînement est fini. Ce soir, la perle part pour de vrai.' },
    en: { name: 'Tomorrow', line: 'Almost everything here is still being built. No date has been set.', end: 'Practice is over. Tonight, the pearl leaves for real.' }, },
  { isles: ['observatoire'],
    fr: { name: 'Ce soir', line: 'Le vrai paiement, avec tout ce que tu as appris.', end: 'Huit îles, une chaîne, et nos 80 SYS à bon port.' },
    en: { name: 'Tonight', line: 'The real payment, with everything you’ve learned.', end: 'Eight islands, one chain, and our 80 SYS safely in port.' }, },
];
