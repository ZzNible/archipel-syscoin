// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Jumeaux',
    _teach: 'Payer de deux façons, puis retrouver les jumeaux.',
    _question: 'Pourquoi Syscoin a-t-il deux moitiés ?',
    _answer: 'Core pour les pièces, NEVM pour les applications. Ensemble, une seule histoire : la couche 1.',

    _points: ['Sur Core, une pièce se dépense entière, et la monnaie revient.', 'Sur NEVM, un contrat suit sa règle tout seul.', 'Les deux moitiés avancent et reculent ensemble.'],
    _next: 'Et avec des milliers d’applications, comment ne pas ralentir tout le monde ?',
    _w1: 'Core et NEVM avancent ensemble aujourd’hui.',

    m1: 'Moi, c’est Ida. Je veille sur Core. Il fait une seule chose, et il la fait bien : déplacer des pièces.',
    m2: 'Au-dessus, une rangée sans couleur, avec autant de blocs. À quoi sert-elle ? D’abord, payons en bas.',

    j1: 'Sur Core, l’argent existe sous forme de **pièces**. Tu en as deux, 50 et 40. Une pièce se dépense entière.',
    o1: 'Paie 80 avec tes deux pièces',
    l1: 'Ta monnaie',
    l2: 'Frais',
    e1: 'Une seule pièce ne suffit pas pour 80. Ajoute l’autre.',
    j3: 'Notre perle de 80, et presque 10 de **monnaie**. La miette paie le réseau : ce sont les frais.',
    j3x: 'Comme à la boulangerie : tu donnes un billet entier, et on te rend la monnaie. Sauf qu’ici, ta monnaie est une pièce toute neuve, à toi. Cette façon de compter s’appelle [[utxo|UTXO]]. Bitcoin compte pareil.',

    n1: 'Moi, c’est Noé. Astra veut réunir 400 SYS pour un télescope. Sinon, remboursement pour tout le monde.',
    n2: 'Qui va s’en charger ? Un **contrat** : un programme posé dans la chaîne, qui suit sa règle et rien d’autre.',
    n2x: 'Pense à un distributeur de boissons : tu paies, il donne, sans vendeur. Chacun peut lire la règle d’un contrat avant de payer. Les nœuds l’exécutent tous et trouvent le même résultat. Un contrat peut vendre des billets, prêter ou compter des votes.',
    n3: 'Les contrats vivent dans cette rangée : **NEVM**. Elle marche comme Ethereum, une chaîne connue pour ses applications.',
    j4: 'Ici, pas de pièces : ton argent est un nombre sur un **compte**. Le contrat a déjà réuni 320.',
    o2: 'Touche ton compte pour payer 80',
    l3: 'Ton compte',
    l4: 'Le contrat',
    e2: 'Celui-là, c’est le contrat. Ton compte est à gauche.',
    j5: '400 ! Le but est atteint, alors le contrat verse tout à Astra. Personne n’a eu à le lui demander.',

    j7: 'Deux façons de compter, une seule histoire : chaque bloc bleu porte l’empreinte d’un bloc violet, son **jumeau**.',
    o3: 'Trouve le jumeau du bloc bleu',
    e3: 'Presque. Compare les deux dessins : un trait n’est pas à sa place.',
    j8: 'Même empreinte, ce sont bien les jumeaux. Un seul minage et un seul verrou protègent les deux.',
    j9: 'Des jumeaux, ça monte ensemble. Pose les paires bien droit.',
    o4: 'Touche quand la paire est alignée',
    e4: 'Un peu à côté. La paire repasse, prends ton temps.',
    j10: 'Et quand Core recule d’un bloc, comme aux Fourches, NEVM recule aussi.',

    m3: 'Core et NEVM sont les deux moitiés de la **couche 1**, la base de Syscoin. On dit aussi L1.',
    m3x: 'Pourquoi ne pas tout mettre ensemble ? Core reste simple, donc plus facile à vérifier et à protéger. NEVM est plus souple, et plus complexe. Chaque moitié fait son travail, et elles partagent la même histoire.',
    m4: 'Ici, chaque nœud vérifie tout. Et si des milliers d’applications arrivent en même temps ?',

    q: 'Core abandonne son dernier bloc. Que fait NEVM ?',
    q1: 'NEVM continue comme si de rien n’était',
    q2: 'NEVM recule d’un bloc aussi',
    q3: 'NEVM s’arrête pour de bon',
    why: 'Un bloc violet n’a de place qu’à côté de son jumeau. Si l’un part, l’autre aussi.',
  },
  en: {
    _name: 'The Twins',
    _teach: 'Pay in two ways, then find the twins.',
    _question: 'Why does Syscoin have two halves?',
    _answer: 'Core for coins, NEVM for applications. Together, one single history: layer 1.',

    _points: ['On Core, a coin is spent whole, and your change comes back.', 'On NEVM, a contract follows its rule by itself.', 'The two halves step forward and back together.'],
    _next: 'With thousands of applications, how do you avoid slowing everyone down?',
    _w1: 'Core and NEVM move forward together today.',

    m1: 'I’m Ida. I look after Core. It does one thing, and does it well: it moves coins.',
    m2: 'Above it, a row with no color, and just as many blocks. What is it for? First, let’s pay down here.',

    j1: 'On Core, money exists as **coins**. You have two, 50 and 40. A coin is always spent whole.',
    o1: 'Pay 80 with your two coins',
    l1: 'Your change',
    l2: 'Fee',
    e1: 'One coin isn’t enough for 80. Add the other one.',
    j3: 'There’s our pearl of 80, and almost 10 in **change**. The crumb pays the network: that’s the fee.',
    j3x: 'Like at a bakery: you hand over a whole bill and get change back. Except here, your change is a brand-new coin that belongs to you. This way of counting is called [[utxo|UTXO]]. Bitcoin counts the same way.',

    n1: 'I’m Noé. Astra wants to raise 400 SYS for a telescope. Otherwise, everyone gets their money back.',
    n2: 'Who will handle it? A **contract**: a program that lives in the chain and follows its rule, nothing else.',
    n2x: 'Think of a vending machine: you pay, it delivers, with no clerk. Anyone can read a contract’s rule before paying. The nodes all run it and get the same result. A contract can sell tickets, make loans or count votes.',
    n3: 'Contracts live in this row: **NEVM**. It works like Ethereum, a chain known for its applications.',
    j4: 'No coins here: your money is a number in an **account**. The contract has already raised 320.',
    o2: 'Tap your account to pay 80',
    l3: 'Your account',
    l4: 'The contract',
    e2: 'That one is the contract. Your account is on the left.',
    j5: '400! The goal is met, so the contract pays it all to Astra. Nobody had to ask.',

    j7: 'Two ways to count, one single history: every blue block carries the fingerprint of a violet one, its **twin**.',
    o3: 'Find the blue block’s twin',
    e3: 'Close. Compare the two patterns: one line is out of place.',
    j8: 'Same fingerprint, so these are the twins. One round of mining and one lock protect them both.',
    j9: 'Twins go up together. Stack the pairs nice and straight.',
    o4: 'Tap when the pair lines up',
    e4: 'A little off. The pair will swing back, so take your time.',
    j10: 'And when Core steps back a block, like at the Forks, so does NEVM.',

    m3: 'Core and NEVM are the two halves of **layer 1**, the base of Syscoin. People also call it L1.',
    m3x: 'Why not put everything together? Core stays simple, so it’s easier to check and to protect. NEVM is more flexible, and more complex. Each half does its own job, and they share the same history.',
    m4: 'Here, every node checks everything. What if thousands of applications show up at once?',

    q: 'Core abandons its latest block. What does NEVM do?',
    q1: 'NEVM carries on as if nothing happened',
    q2: 'NEVM steps back a block too',
    q3: 'NEVM stops for good',
    why: 'A violet block only has a place next to its twin. If one leaves, so does the other.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
