// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Fourches',
    _teach: 'Choisir entre deux versions de la chaîne.',
    _question: 'Quand la chaîne se sépare en deux, qui a raison ?',
    _answer: 'La branche qui a coûté le plus de travail gagne, même plus courte.',

    _points: ['Chaque nœud garde sa copie et vérifie les blocs lui-même.', 'Tous suivent la même règle, et arrivent à la même réponse.', 'Chaque bloc ajouté après le paiement le protège un peu plus, sans garantie.'],
    _next: 'Alors, qui peut rendre un paiement définitif ?',
    _w1: 'Chaque nœud Syscoin applique cette règle aujourd’hui.',

    m1: 'Moi, c’est Orso. La rangée bleue tourne. Mais qui la garde ? Beaucoup de monde, un peu partout.',
    m2: 'Un **nœud**, c’est un ordinateur qui garde sa copie du livre. Il vérifie les blocs lui-même. En voici quatre.',
    m2x: 'N’importe qui peut en faire tourner un. Un nœud n’attend l’avis de personne : il vérifie lui-même chaque nouveau bloc, signatures comprises. Si un bloc ne respecte pas les règles, il le refuse, même si tous ses voisins l’acceptent.',

    r1: 'Parfois, deux mineurs gagnent la course en même temps. La chaîne se sépare alors en deux **branches**.',
    r2: 'Chaque branche grandit. À gauche, avec notre perle, quatre blocs légers. À droite, trois blocs lourds.',
    o1: 'Touche la balance pour la libérer',
    l1: '4 blocs légers',
    l2: '3 blocs lourds',
    r3: 'À droite ! Ces trois blocs ont demandé plus de calcul. Tout ce calcul additionné, c’est le **travail**.',
    r3x: 'Pourquoi peser, au lieu de compter ? À la Forge, plus la cible est petite, plus il faut d’essais, et plus le bloc est lourd. Pour tricher, on peut empiler des blocs faciles, mais le travail ne s’invente pas. En vrai, deux blocs voisins pèsent presque pareil : ici, l’écart est exagéré.',

    r4: 'Tous les nœuds suivent la même règle : garder la branche qui a coûté le plus de travail.',
    o2: 'Glisse ton nœud sur la branche à garder',
    l3: 'Ton nœud',
    e1: 'Elle a plus de blocs, mais moins de travail. Souviens-toi de la balance.',
    r5: 'Plus courte, mais plus lourde : elle gagne. Et chaque nœud arrive seul à la même réponse.',
    r6: 'Et notre perle ? Sa branche est abandonnée : retour en salle d’attente, jusqu’au prochain bloc.',
    o3: 'Glisse la perle dans le prochain bloc',
    l4: 'Salle d’attente',
    e2: 'Ce bloc est déjà fermé. Le prochain est encore ouvert.',
    r7: 'Rien n’est perdu, cette fois. Ce changement de branche s’appelle une [[reorg|réorganisation]].',

    r8: 'Quelqu’un triche pour reprendre un paiement de notre bloc. Si sa branche devient la plus lourde, notre perle s’efface aussi.',
    r8x: 'C’est la triche la plus connue : payer, recevoir la marchandise, puis montrer une branche où le même argent est allé ailleurs. Le premier paiement ne peut plus y entrer : il n’y a plus rien à dépenser. C’est la double dépense. Voilà pourquoi on attend avant de livrer.',
    o4: 'Touche chaque nouveau bloc pour l’accrocher',
    l5: 'La triche',
    r9: 'Chaque bloc ajoute du travail à refaire. Effacer la perle devient très cher, mais jamais impossible.',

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
    _question: 'When the chain splits in two, which side is right?',
    _answer: 'The branch that took the most work wins, even when it’s shorter.',

    _points: ['Every node keeps its own copy and checks the blocks itself.', 'They all follow the same rule, and reach the same answer.', 'Every block added after a payment protects it a little more, with no guarantee.'],
    _next: 'So who can make a payment final?',
    _w1: 'Every Syscoin node follows this rule today.',

    m1: 'I’m Orso. The blue row is running. But who keeps the book? A lot of people, all over the world.',
    m2: 'A **node** is a computer that keeps its own copy of the book. It checks the blocks itself. Here are four.',
    m2x: 'Anyone can run one. A node doesn’t wait for anyone’s opinion: it checks every new block itself, signatures included. If a block breaks the rules, the node refuses it, even if all its neighbors accept it.',

    r1: 'Sometimes two miners win the race at the same time. The chain then splits into two **branches**.',
    r2: 'Each branch grows. On the left, with our pearl, four light blocks. On the right, three heavy ones.',
    o1: 'Tap to release the scale',
    l1: '4 light blocks',
    l2: '3 heavy blocks',
    r3: 'It tips to the right! Those blocks took more computing. All that computing, added up, is called **work**.',
    r3x: 'Why weigh the blocks instead of counting them? Back at the Forge, the smaller the target, the more tries it takes, and the heavier the block. A cheater can stack up easy blocks, but work can’t be faked. In real life, neighboring blocks weigh almost the same: here, the gap is exaggerated.',

    r4: 'All nodes follow the same rule: keep the branch that took the most work.',
    o2: 'Put your node on the branch it should keep',
    l3: 'Your node',
    e1: 'More blocks, but less work. Remember the scale.',
    r5: 'Shorter but heavier, so it wins. And every node gets to the same answer on its own.',
    r6: 'And our pearl? Its branch was abandoned, so it’s back to the waiting room until the next block.',
    o3: 'Slide the pearl into the next block',
    l4: 'Waiting room',
    e2: 'That block is already closed. The next one is still open.',
    r7: 'Nothing lost, this time. Switching branches is called a [[reorg|reorganization]].',

    r8: 'Someone is cheating to take back a payment in our block. If their branch becomes the heavier one, our pearl is erased too.',
    r8x: 'It’s the best-known trick: pay, get the goods, then show a branch where the same money went somewhere else. The first payment can’t get in anymore: there’s nothing left to spend. It’s called a double spend. That’s why sellers wait before they deliver.',
    o4: 'Tap to add blocks after the pearl',
    l5: 'The cheater',
    r9: 'Each block adds work to redo. Erasing gets very expensive, but never impossible.',

    m3: 'Back to the model. The nodes look after Core. Each has its own copy, and all follow the same rule.',
    m4: 'What’s still missing is a **lock** that even a heavier branch can’t break.',

    q: 'Five light blocks on one side, three heavy ones on the other. What does your node look at?',
    q1: 'The number of blocks',
    q2: 'The total work on each side',
    q3: 'Nothing: it keeps both, so nobody gets upset',
    why: 'It adds up the work in each branch and keeps the heavier one. Length doesn’t count.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1']];
