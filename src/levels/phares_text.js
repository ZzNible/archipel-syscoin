// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Phares',
    _teach: 'Poser un verrou que la triche ne peut pas forcer.',
    _question: 'Qui peut rendre un paiement définitif ?',
    _answer: 'Les Sentries. Leur verrou protège un bloc, et tous ceux d’avant.',

    _points: ['Trois phares sur quatre posent le verrou.', 'Une branche plus lourde ne peut plus effacer le paiement.', 'Si les Sentries se taisent, les blocs continuent, sans nouveau verrou.'],
    _next: 'La base est protégée. Mais comment y faire tourner des applications ?',
    _w1: 'Les Sentries verrouillent déjà la chaîne aujourd’hui.',
    _w2: '« En intégration » veut dire : pas encore en service. C’est le cas du verrou fait d’empreintes. Aucune date n’est fixée.',

    m1: 'Moi, c’est Vega. Orso te l’a dit : effacer un paiement coûte très cher, mais reste possible.',
    m2: 'Alors certains nœuds font plus que garder leur copie : ils montent la garde. Ce sont les **Sentry Nodes**.',

    p1: 'Chaque Sentry met 100 000 SYS de côté. Inventer mille faux Sentries pour tricher coûterait donc très cher.',
    p1x: 'Sans cette réserve, une seule personne pourrait inventer mille faux Sentries. Elle poserait alors les verrous à sa guise. La réserve reste à son propriétaire, mais elle ne doit pas bouger. En échange, les Sentries sont payés, chacun à son tour.',
    p2: 'Les Sentries ne fabriquent pas les blocs : ils les signent. Un phare réunit 400 Sentries.',
    o1: 'Garde le doigt sur le phare',
    l1: '{n} sur 400',
    e1: 'Il faut 240 signatures. Garde le doigt appuyé.',
    p3: '240 Sentries signent le même bloc : c’est assez, ce phare dit oui. Il faudra trois phares sur quatre.',
    o2: 'Touche deux autres phares pour les allumer',
    l2: 'Verrou',
    p4: 'Trois phares, et le **verrou** se ferme. Son nom technique : [[chainlock|ChainLock]].',
    p5: 'Tous les blocs d’avant sont verrouillés aussi, et notre perle avec eux.',

    p6: 'Revoilà la branche plus lourde. Cette fois, c’est toi qui triches : essaie de l’accrocher à un bloc déjà verrouillé.',
    o3: 'Glisse la branche rouge jusqu’à l’anneau blanc',
    l3: 'La triche',
    e2: 'Vise le petit anneau blanc, à côté de notre perle.',
    p7: 'Refusée, même plus lourde. Les nœuds regardent d’abord le verrou, et ensuite seulement le travail.',
    p7x: 'Et si les Sentries trichaient ? Un verrou ne rend pas valable un mauvais bloc : chaque nœud continue de vérifier les blocs. Le verrou tranche seulement entre deux branches valables. Tout ce qui vient avant lui est définitif : c’est la [[finality|finalité]].',

    p8: 'Une tempête ! Les Sentries ne répondent plus. Les mineurs, eux, continuent.',
    o4: 'Mine trois blocs : touche quand l’anneau se ferme',
    e3: 'Trop tôt. Attends que l’anneau touche le bloc.',
    e4: 'Trop tard. L’anneau revient, prends ton temps.',
    p9: 'Des blocs, mais aucun nouveau verrou. Après le dernier verrou, c’est encore le travail qui décide.',
    p10: 'Les Sentries sont de retour. Un seul verrou protège d’un coup tous les blocs d’avant.',

    p11: 'Aujourd’hui, leurs signatures tiennent bon. Mais un jour, un grand ordinateur **quantique** pourrait les imiter.',
    p11x: 'Une signature cache un calcul très facile dans un sens, et presque impossible dans l’autre. Un grand ordinateur quantique prendrait un raccourci, que les empreintes n’offrent pas. Cette machine n’existe pas encore, mais une chaîne doit durer longtemps : mieux vaut s’y préparer tôt.',
    l5: 'Quantique',
    o5: 'Suis la ligne pour graver les empreintes',
    e5: 'Pars de la gauche, et suis la ligne vers la droite.',
    l4: 'En intégration',
    p12: 'On prépare donc un verrou signé avec des **empreintes**, comme celles des blocs. Il est conçu pour résister à cet ordinateur.',

    m3: 'Voilà les Sentries à leur place, autour de Core. Derrière leur verrou, plus rien ne bouge.',
    m4: 'Cette rangée sait payer. Pour des applications, comme une cagnotte ou un jeu, il en faut une autre.',

    q: 'Deux phares sur quatre tombent en panne. Que se passe-t-il ?',
    q1: 'Les blocs continuent, sans nouveau verrou',
    q2: 'La chaîne s’arrête',
    q3: 'Les anciens verrous s’ouvrent',
    why: 'Il faut trois phares pour un nouveau verrou. Les anciens verrous tiennent bon, et les mineurs continuent.',
  },
  en: {
    _name: 'The Lighthouses',
    _teach: 'Set a lock, so the cheater can’t get through anymore.',
    _question: 'Who can make a payment final?',
    _answer: 'The Sentries. Their lock protects a block and everything before it.',

    _points: ['It takes three lighthouses out of four to close the lock.', 'After that, a heavier branch can’t erase the payment anymore.', 'If the Sentries go quiet, blocks keep coming, without new locks.'],
    _next: 'The base is protected. But how do you run applications on it?',
    _w1: 'The Sentries already lock the chain today.',
    _w2: '“In integration” means not live yet. The lock made of fingerprints is at that stage, with no date.',

    m1: 'I’m Vega. Orso told you: erasing a payment is very expensive, but still possible.',
    m2: 'So some nodes do more than keep a copy: they stand guard. They’re called **Sentry Nodes**.',

    p1: 'Each Sentry sets aside 100,000 SYS. So creating a thousand fake ones to cheat would be very expensive.',
    p1x: 'Without that reserve, one person could invent a thousand fake guards and set the locks at will. The money still belongs to its owner, but it has to stay where it is. In return, the Sentries take turns getting paid.',
    p2: 'Sentries don’t make the blocks, they sign them. Each lighthouse stands for a group of 400 Sentries.',
    o1: 'Press and hold the lighthouse',
    l1: '{n} of 400',
    e1: 'This lighthouse needs 240 signatures. Keep holding.',
    p3: 'That’s 240 signatures on one block. It’s enough: this lighthouse says yes. We need three lighthouses out of four.',
    o2: 'Tap two more lighthouses to light them',
    l2: 'Lock',
    p4: 'Three lighthouses, and the **lock** closes. Its technical name is [[chainlock|ChainLock]].',
    p5: 'Every block before it is locked too, and our pearl along with them.',

    p6: 'The cheater is back, with that heavier branch. Play the part: try to hook it onto a block that’s already locked.',
    o3: 'Slide the red branch to the white ring',
    l3: 'The cheater',
    e2: 'Aim for the small white ring, next to our pearl.',
    p7: 'Refused, even though it’s heavier. Nodes obey the lock before they compare work.',
    p7x: 'What if the Sentries cheated? A lock doesn’t make a bad block valid: every node still checks the blocks. The lock only decides between two valid branches. Everything up to the lock is final. That’s called [[finality|finality]].',

    p8: 'A storm! The Sentries have gone quiet. The miners keep going.',
    o4: 'Mine three blocks: tap when the ring closes',
    e3: 'Too early. Wait until the ring meets the block.',
    e4: 'Too late. The ring is coming back, take your time.',
    p9: 'New blocks, but no new lock. After the last lock, work decides again.',
    p10: 'The Sentries are back. A single lock covers every block before it at once.',

    p11: 'Today, their signatures hold. But one day, a large **quantum** computer could fake them.',
    p11x: 'A signature relies on a calculation that’s easy one way and nearly impossible the other way. A large quantum computer would take a shortcut, one that fingerprints don’t offer. None exists yet, but a chain has to last a long time, so the work starts early.',
    l5: 'Quantum',
    o5: 'Follow the line to engrave the fingerprints',
    e5: 'Start on the left, and follow the line to the right.',
    l4: 'In integration',
    p12: 'So a new lock is being prepared, signed with **fingerprints** like the ones on blocks. It’s designed to resist that machine.',

    m3: 'The Sentries are in place, around Core. Behind their lock, nothing moves anymore.',
    m4: 'This row handles payments. For applications, like a fundraiser or a game, we need another row.',

    q: 'Two of the four lighthouses break down. What happens?',
    q1: 'Blocks keep coming, without new locks',
    q2: 'The chain stops',
    q3: 'The old locks pop open',
    why: 'A new lock takes three lighthouses. The old locks hold, and the miners keep going.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1'], ['integration', '_w2']];
