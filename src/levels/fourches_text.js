// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Fourches',
    _teach: 'Choisir entre deux versions de la chaîne.',
    _question: 'Et si deux versions de la chaîne existent ?',
    _answer: 'La branche qui a coûté le plus de travail gagne, même plus courte.',

    _points: ['Chaque nœud garde sa copie et vérifie tout lui-même.', 'Tous suivent la même règle : garder la branche qui a coûté le plus de travail.', 'Chaque bloc ajouté après protège un peu plus, sans garantie.'],
    _next: 'Alors, qui peut rendre un paiement définitif ?',
    _w1: 'Chaque nœud Syscoin applique cette règle aujourd’hui.',

    m1: 'Moi, c’est Orso. La rangée bleue tourne. Mais qui la garde ? Beaucoup de monde, et personne ne commande.',
    m2: 'Un **nœud**, c’est un ordinateur qui garde sa copie du livre et vérifie tout lui-même. En voici quatre.',
    m2x: 'N’importe qui peut en faire tourner un. Un nœud ne croit personne sur parole : il relit chaque signature et chaque bloc. Si un bloc ne respecte pas les règles, il le refuse, même si tous ses voisins l’acceptent.',

    r1: 'Parfois, deux mineurs trouvent un bloc en même temps. La chaîne se sépare alors en deux **branches**.',
    r2: 'Notre perle est à gauche. D’un côté, quatre blocs légers. De l’autre, trois blocs lourds.',
    o1: 'Libère la balance',
    l1: '4 blocs légers',
    l2: '3 blocs lourds',
    r3: 'À droite ! Ses blocs ont demandé plus de calcul. Tout ce calcul additionné s’appelle le **travail**.',
    r3x: 'Pourquoi peser, au lieu de compter les blocs ? Parce qu’un bloc facile à fabriquer ne protège presque rien : un tricheur pourrait en empiler des dizaines. Le travail, lui, ne s’invente pas. Il a fallu faire tourner les machines.',

    r4: 'Tous les nœuds suivent la même règle : garder la branche qui a coûté le plus de travail.',
    o2: 'Pose ton nœud sur la branche qu’il garde',
    l3: 'Ton nœud',
    e1: 'Elle a plus de blocs, mais moins de travail. Souviens-toi de la balance.',
    r5: 'Plus courte, mais plus lourde : elle gagne. Et chaque nœud arrive seul à la même réponse.',
    r6: 'Et notre perle ? Sa branche est abandonnée, alors la perle attend un nouveau bloc.',
    o3: 'Remets la perle dans le prochain bloc',
    l4: 'Salle d’attente',
    e2: 'Ce bloc est déjà fermé. Le prochain est encore ouvert.',
    r7: 'Rien n’est perdu, cette fois. Changer de branche s’appelle une [[reorg|réorganisation]].',

    r8: 'Un tricheur prépare une branche plus lourde, sans notre paiement. S’il la montre, la perle s’efface.',
    r8x: 'C’est la triche la plus connue : payer, recevoir la marchandise, puis montrer une autre branche où ce paiement n’existe pas. On l’appelle la double dépense. Voilà pourquoi on attend avant de livrer.',
    o4: 'Ajoute des blocs après la perle',
    l5: 'Le tricheur',
    r9: 'Chaque bloc ajoute du travail à refaire. Effacer devient très cher, mais jamais impossible.',

    m3: 'Retour à la maquette. Les nœuds gardent Core : chacun sa copie, tous la même règle.',
    m4: 'Il manque encore un **verrou**, que même une branche plus lourde ne pourrait pas forcer.',

    q: 'Cinq blocs légers d’un côté, trois blocs lourds de l’autre. Que regarde ton nœud ?',
    q1: 'Le nombre de blocs',
    q2: 'Le travail total de chaque côté',
    q3: 'Rien : il garde les deux, pour ne vexer personne',
    why: 'Il additionne le travail de chaque branche et garde la plus lourde. La longueur ne compte pas.',
  },
  en: {
    _name: 'The Forks',
    _teach: 'Choose between two versions of the chain.',
    _question: 'What if there are two versions of the chain?',
    _answer: 'The branch that cost the most work wins, even when it’s shorter.',

    _points: ['Every node keeps its own copy and checks everything itself.', 'They all follow the same rule: keep the branch that cost the most work.', 'Every block added after it protects a little more, with no guarantee.'],
    _next: 'So who can make a payment final?',
    _w1: 'Every Syscoin node follows this rule today.',

    m1: 'I’m Orso. The blue row is running. But who keeps it? A lot of people, and nobody’s in charge.',
    m2: 'A **node** is a computer that keeps its own copy of the book and checks everything itself. Here are four.',
    m2x: 'Anyone can run one. A node takes nobody’s word for it: it checks every signature and every block. If a block breaks the rules, it refuses it, even if all its neighbors accept it.',

    r1: 'Sometimes two miners find a block at the same time. The chain then splits into two **branches**.',
    r2: 'Our pearl is on the left. On one side, four light blocks. On the other, three heavy ones.',
    o1: 'Release the scale',
    l1: '4 light blocks',
    l2: '3 heavy blocks',
    r3: 'To the right! Its blocks took more computing. All that computing, added up, is called **work**.',
    r3x: 'Why weigh the blocks instead of counting them? Because a block that’s easy to make protects almost nothing: a cheater could stack up dozens. Work can’t be made up. The machines really had to run.',

    r4: 'All nodes follow the same rule: keep the branch that cost the most work.',
    o2: 'Set your node on the branch it keeps',
    l3: 'Your node',
    e1: 'More blocks, but less work. Remember the scale.',
    r5: 'Shorter but heavier, so it wins. And every node gets to the same answer on its own.',
    r6: 'And our pearl? Its branch was abandoned, so the pearl is waiting for a new block.',
    o3: 'Put the pearl in the next block',
    l4: 'Waiting room',
    e2: 'That block is already closed. The next one is still open.',
    r7: 'Nothing lost, this time. Switching branches is called a [[reorg|reorganization]].',

    r8: 'A cheater is building a heavier branch, without our payment. If it comes out, our pearl is erased.',
    r8x: 'It’s the best-known cheat: pay, get the goods, then bring out another branch where that payment doesn’t exist. It’s called a double spend. That’s why sellers wait before they deliver.',
    o4: 'Add blocks after the pearl',
    l5: 'The cheater',
    r9: 'Each block adds work to redo. Erasing gets very expensive, but never impossible.',

    m3: 'Back to the model. The nodes keep Core: each has its own copy, and all follow the same rule.',
    m4: 'What’s still missing is a **lock** that even a heavier branch couldn’t force.',

    q: 'Five light blocks on one side, three heavy ones on the other. What does your node look at?',
    q1: 'The number of blocks',
    q2: 'The total work on each side',
    q3: 'Nothing: it keeps both, so nobody gets upset',
    why: 'It adds up the work in each branch and keeps the heavier one. Length doesn’t count.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
