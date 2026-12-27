// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Jumeaux',
    _teach: 'Payer de deux façons, puis retrouver les jumeaux.',
    _question: 'Pourquoi Syscoin a-t-il deux moitiés ?',
    _answer: 'Une moitié pour les pièces, une pour les applications, et une seule chaîne.',

    _points: ['Sur Core, une pièce se dépense entière, et la monnaie revient.', 'Sur NEVM, payer fait baisser un nombre.', 'Les deux moitiés montent et reculent ensemble.'],
    _next: 'Et avec des milliers d’applications, comment ne pas ralentir tout le monde ?',
    _w1: 'Core et NEVM avancent ensemble aujourd’hui.',

    j1: 'Je veille sur **Core**, la moitié bleue. Ici, l’argent existe sous forme de **pièces**.',
    j2: 'Revenons juste avant le paiement : tu avais deux pièces, 50 et 40. Une pièce se dépense toujours entière.',
    o1: 'Paie 80 avec tes deux pièces',
    l1: 'Ta monnaie',
    l2: 'Frais',
    e1: 'Une seule pièce ne suffit pas pour 80. Ajoute l’autre.',
    j3: 'Voilà notre perle de 80, et presque 10 de **monnaie**. La miette paie le réseau : ce sont les frais.',

    j4: 'Je garde **NEVM**, la moitié violette. Comme la chaîne Ethereum, elle fait tourner des applications.',
    j5: 'Ses programmes s’appellent des **contrats**. Rejouons : ici, l’argent est un nombre sur un **compte**.',
    o2: 'Touche ton compte pour payer 80',
    l3: 'Ton compte',
    l4: 'Compte d’Astra',
    e2: 'Celui-là, c’est le compte d’Astra. Le tien est à gauche.',
    j6: 'Ton nombre baisse, celui d’Astra monte. Pas de pièce, pas de monnaie à rendre.',

    j7: 'Deux façons de compter, une seule chaîne. Chaque bloc bleu porte l’empreinte d’un bloc violet.',
    o3: 'Trouve le jumeau du bloc bleu',
    e3: 'Presque. Compare les deux dessins : un trait n’est pas à sa place.',
    j8: 'Même empreinte, ce sont bien les jumeaux. Un faux se verrait tout de suite.',

    j9: 'Des jumeaux, ça monte ensemble. Pose les paires bien droit.',
    o4: 'Touche quand la paire est alignée',
    e4: 'Un peu à côté. La paire repasse, prends ton temps.',
    j10: 'Et quand Core recule d’un bloc, comme aux Fourches, NEVM recule aussi.',

    q: 'Core abandonne son dernier bloc. Que fait NEVM ?',
    q1: 'NEVM continue comme si de rien n’était',
    q2: 'NEVM recule d’un bloc aussi',
    q3: 'NEVM s’arrête pour de bon',
    why: 'Un bloc violet n’a de place qu’à côté de son jumeau. Si l’un part, l’autre aussi.',
  },
  en: {
    _name: 'The Twins',
    _teach: 'Pay in two ways, then find the twins.',
    _question: 'Why does Syscoin have two halves?',
    _answer: 'One half for coins, one half for applications, and a single chain.',

    _points: ['On Core, a coin is spent whole, and your change comes back.', 'On NEVM, paying makes a number go down.', 'The two halves go up and step back together.'],
    _next: 'With thousands of applications, how do you avoid slowing everyone down?',
    _w1: 'Core and NEVM move forward together today.',

    j1: 'I look after **Core**, the blue half. Here, money exists as **coins**.',
    j2: 'Back to just before the payment: you had two coins, 50 and 40. A coin is always spent whole.',
    o1: 'Pay 80 with your two coins',
    l1: 'Your change',
    l2: 'Fee',
    e1: 'One coin isn’t enough for 80. Add the other one.',
    j3: 'There’s our pearl of 80, and almost 10 in **change**. The crumb pays the network: that’s the fee.',

    j4: 'And I look after **NEVM**, the violet half. Like Ethereum, another chain, it runs applications.',
    j5: 'Its programs are called **contracts**. Let’s replay the payment: here, money is a number in an **account**.',
    o2: 'Tap your account to pay 80',
    l3: 'Your account',
    l4: 'Astra’s account',
    e2: 'That one is Astra’s account. Yours is on the left.',
    j6: 'Your number goes down, Astra’s goes up. No coins, no change to give back.',

    j7: 'Two ways to count, one chain. Every blue block carries the fingerprint of a violet one.',
    o3: 'Find the blue block’s twin',
    e3: 'Close. Compare the two patterns: one line is out of place.',
    j8: 'Same fingerprint, so these are the twins. A fake would show right away.',

    j9: 'Twins go up together. Stack the pairs nice and straight.',
    o4: 'Tap when the pair lines up',
    e4: 'A little off. The pair will swing back, so take your time.',
    j10: 'And when Core steps back a block, like at the Forks, so does NEVM.',

    q: 'Core abandons its latest block. What does NEVM do?',
    q1: 'NEVM carries on as if nothing happened',
    q2: 'NEVM steps back a block too',
    q3: 'NEVM stops for good',
    why: 'A violet block only has a place next to its twin. If one leaves, so does the other.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
