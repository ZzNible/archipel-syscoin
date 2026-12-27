// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Fourches',
    _teach: 'Choisir entre deux versions de la chaîne.',
    _question: 'Et si deux versions de la chaîne existent ?',
    _answer: 'La branche qui a coûté le plus de travail gagne, même plus courte.',

    _points: ['Ton nœud garde une seule version de la chaîne.', 'Un paiement abandonné peut revenir dans un autre bloc.', 'Chaque bloc au-dessus protège un peu plus, sans garantie.'],
    _next: 'Alors, qui peut rendre un paiement définitif ?',
    _w1: 'Chaque nœud Syscoin applique cette règle aujourd’hui.',

    r1: 'Ici, la chaîne se sépare en deux **branches**. Notre perle est dans celle de gauche.',
    r2: 'Chacune a grandi : quatre blocs légers contre trois blocs lourds. De quel côté ça penche ?',
    o1: 'Libère la balance',
    l1: '4 blocs légers',
    l2: '3 blocs lourds',
    r3: 'À droite ! Ses blocs ont demandé plus de calcul. Tout ce calcul additionné s’appelle le **travail**.',

    r4: 'Un **nœud**, c’est une machine qui garde sa copie du livre. Cette lanterne, c’est ton nœud.',
    r5: 'Il ne garde qu’une version : celle qui a coûté le plus de travail.',
    o2: 'Pose ton nœud sur la branche qu’il garde',
    l3: 'Ton nœud',
    e1: 'Elle a plus de blocs, mais moins de travail. Souviens-toi de la balance.',
    r6: 'Plus courte, mais plus lourde : c’est elle qui gagne.',

    r7: 'Et notre perle ? Sa branche est abandonnée, alors la perle attend un nouveau bloc.',
    o3: 'Remets la perle dans le prochain bloc',
    l4: 'Salle d’attente',
    e2: 'Ce bloc est déjà fermé. Le prochain est tout en haut, encore ouvert.',
    r8: 'Rien n’est perdu, cette fois. Changer de branche s’appelle une [[reorg|réorganisation]].',

    r9: 'Un tricheur prépare une branche plus lourde, sans notre paiement. S’il la montre, la perle s’efface.',
    o4: 'Empile des blocs au-dessus de la perle',
    l5: 'Le tricheur',
    r10: 'Chaque bloc ajoute du travail à refaire. Effacer devient très cher, mais jamais impossible.',

    q: 'Cinq blocs légers d’un côté, trois blocs lourds de l’autre. Que regarde ton nœud ?',
    q1: 'Le nombre de blocs',
    q2: 'Le travail total de chaque côté',
    q3: 'Rien : il garde les deux, pour ne vexer personne',
    why: 'Il additionne le travail de chaque branche et garde la plus lourde. La longueur ne compte pas.',
  },
  en: {
    _name: 'The Forks',
    _teach: 'Choose between two versions of the chain.',
    _question: 'What if there are two versions of the chain?',
    _answer: 'The branch that cost the most work wins, even when it’s shorter.',

    _points: ['Your node keeps a single version of the chain.', 'An abandoned payment can come back in another block.', 'Every block on top protects a little more, with no guarantee.'],
    _next: 'So who can make a payment final?',
    _w1: 'Every Syscoin node follows this rule today.',

    r1: 'Here the chain splits into two **branches**. Our pearl is in the one on the left.',
    r2: 'Both have grown: four light blocks against three heavy ones. Which way does it tip?',
    o1: 'Release the scale',
    l1: '4 light blocks',
    l2: '3 heavy blocks',
    r3: 'To the right! Its blocks took more computing. All that computing, added up, is called **work**.',

    r4: 'A **node** is a machine that keeps its own copy of the book. This lantern is your node.',
    r5: 'It keeps a single version: the one that cost the most work.',
    o2: 'Set your node on the branch it keeps',
    l3: 'Your node',
    e1: 'More blocks, but less work. Remember the scale.',
    r6: 'Shorter but heavier, so it wins.',

    r7: 'And our pearl? Its branch was abandoned, so the pearl is waiting for a new block.',
    o3: 'Put the pearl in the next block',
    l4: 'Waiting room',
    e2: 'That block is already closed. The next one is at the top, still open.',
    r8: 'Nothing lost, this time. Switching branches is called a [[reorg|reorganization]].',

    r9: 'A cheater is building a heavier branch, without our payment. If it comes out, our pearl is erased.',
    o4: 'Stack blocks above the pearl',
    l5: 'The cheater',
    r10: 'Each block adds work to redo. Erasing gets very expensive, but never impossible.',

    q: 'Five light blocks on one side, three heavy ones on the other. What does your node look at?',
    q1: 'The number of blocks',
    q2: 'The total work on each side',
    q3: 'Nothing: it keeps both, so nobody gets upset',
    why: 'It adds up the work in each branch and keeps the heavier one. Length doesn’t count.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
