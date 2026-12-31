// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Phares',
    _teach: 'Poser un verrou, pour que le tricheur ne passe plus.',
    _question: 'Qui peut rendre un paiement définitif ?',
    _answer: 'Les Sentries. Leur verrou protège un bloc, et tous ceux d’avant.',

    _points: ['Trois phares sur quatre posent le verrou.', 'Une branche plus lourde ne peut plus l’effacer.', 'Si les Sentries se taisent, les blocs continuent, sans nouveau verrou.'],
    _next: 'La base est protégée. Mais comment y faire tourner des applications ?',
    _w1: 'Les Sentries verrouillent déjà la chaîne aujourd’hui.',
    _w2: '« En intégration » veut dire : pas encore en service. C’est le cas du verrou fait d’empreintes, sans date.',

    m1: 'Moi, c’est Vega. Orso te l’a dit : effacer un paiement coûte très cher, mais reste possible.',
    m2: 'Alors certains nœuds font plus que garder leur copie : ils montent la garde. Ce sont les **Sentry Nodes**.',

    p1: 'Chaque Sentry met 100 000 SYS de côté. En créer des milliers coûterait donc très cher.',
    p1x: 'Sans cette réserve, une seule personne pourrait inventer mille faux gardiens, et décider de tout. L’argent reste à son propriétaire, mais il ne doit pas bouger. En échange, les Sentries sont payés, chacun à son tour.',
    p2: 'Les Sentries ne fabriquent pas les blocs : ils les signent. Un phare réunit 400 Sentries.',
    o1: 'Garde le doigt sur le phare',
    l1: '{n} sur 400',
    e1: 'Pas encore 240 signatures. Garde le doigt appuyé.',
    p3: '240 Sentries signent le même bloc : c’est assez, ce phare dit oui. Il faudra trois phares sur quatre.',
    o2: 'Allume deux autres phares',
    l2: 'Verrou',
    p4: 'Trois phares, et le **verrou** se ferme. Son nom technique : [[chainlock|ChainLock]].',
    p5: 'Tous les blocs d’avant sont verrouillés aussi. Et regarde : notre perle est là.',

    p6: 'Revoilà le tricheur, avec sa branche plus lourde. Essaie de l’accrocher avant le verrou.',
    o3: 'Accroche la branche rouge avant le verrou',
    l3: 'Le tricheur',
    e2: 'Vise le petit anneau blanc, à côté de notre perle.',
    p7: 'Refusée, même plus lourde. Les nœuds respectent le verrou avant de comparer le travail.',
    p7x: 'Le verrou ne rend pas valable un mauvais bloc : chaque nœud continue de tout vérifier. Il tranche entre deux histoires correctes. Tout ce qui est avant lui est définitif : c’est la [[finality|finalité]].',

    p8: 'Une tempête ! Les Sentries ne répondent plus. Les mineurs, eux, continuent.',
    o4: 'Garde le doigt appuyé pour miner',
    e3: 'Les mineurs ne s’arrêtent pas. Garde le doigt appuyé.',
    p9: 'Des blocs, mais aucun nouveau verrou. Après le dernier, le travail décide à nouveau.',
    p10: 'Les Sentries sont de retour. Un seul verrou protège d’un coup tous les blocs d’avant.',

    p11: 'Leurs signatures tiennent bon aujourd’hui. Un futur ordinateur, dit **quantique**, pourrait les imiter.',
    p11x: 'Une signature cache un calcul très facile dans un sens, et presque impossible dans l’autre. Un grand ordinateur quantique prendrait un raccourci. Il n’existe pas encore. Mais une chaîne doit durer longtemps, alors on s’y prépare avant.',
    o5: 'Touche le verrou de demain',
    l4: 'En intégration',
    p12: 'On prépare donc un verrou signé avec des **empreintes**, comme celles des blocs. Il résiste à cette attaque.',

    m3: 'Voilà les Sentries à leur place, autour de Core. Derrière leur verrou, plus rien ne bouge.',
    m4: 'Cette rangée sait payer, et ne rien effacer. Pour faire tourner des applications, il en faut une autre.',

    q: 'Deux phares sur quatre tombent en panne. Que se passe-t-il ?',
    q1: 'Les blocs continuent, sans nouveau verrou',
    q2: 'La chaîne s’arrête',
    q3: 'Les anciens verrous s’ouvrent',
    why: 'Il faut trois phares pour un nouveau verrou. Les anciens tiennent bon, et les mineurs continuent.',
  },
  en: {
    _name: 'The Lighthouses',
    _teach: 'Set a lock, so the cheater can’t get through anymore.',
    _question: 'Who can make a payment final?',
    _answer: 'The Sentries. Their lock protects a block and everything before it.',

    _points: ['Three lighthouses out of four set the lock.', 'A heavier branch can’t erase it anymore.', 'If the Sentries go quiet, blocks keep coming, without new locks.'],
    _next: 'The base is safe. But how do you run applications on it?',
    _w1: 'The Sentries already lock the chain today.',
    _w2: '“In integration” means not live yet. The lock made of fingerprints is at that stage, with no date.',

    m1: 'I’m Vega. Orso told you: erasing a payment is very expensive, but still possible.',
    m2: 'So some nodes do more than keep a copy: they stand guard. They’re called **Sentry Nodes**.',

    p1: 'Each Sentry sets aside 100,000 SYS. So creating thousands of them would be very expensive.',
    p1x: 'Without that reserve, one person could invent a thousand fake guards and decide everything. The money still belongs to its owner, but it has to stay put. In return, Sentries get paid, each in turn.',
    p2: 'Sentries don’t make the blocks, they sign them. One lighthouse gathers 400 Sentries.',
    o1: 'Press and hold the lighthouse',
    l1: '{n} of 400',
    e1: 'Not 240 signatures yet. Keep holding.',
    p3: 'That’s 240 signatures on one block: this lighthouse agrees. We need three lighthouses out of four.',
    o2: 'Light two more lighthouses',
    l2: 'Lock',
    p4: 'Three lighthouses, and the **lock** closes. Its technical name is [[chainlock|ChainLock]].',
    p5: 'Every block before it is locked too. And look: our pearl is right there.',

    p6: 'The cheater is back, with that heavier branch. Try to hook it on before the lock.',
    o3: 'Hook the red branch on before the lock',
    l3: 'The cheater',
    e2: 'Aim for the small white ring, next to our pearl.',
    p7: 'Refused, even though it’s heavier. Nodes obey the lock before they compare work.',
    p7x: 'The lock doesn’t make a bad block valid: every node still checks everything. It settles which of two correct histories to keep. Everything before it is final. That’s called [[finality|finality]].',

    p8: 'A storm! The Sentries have gone quiet. The miners keep going.',
    o4: 'Press and hold to keep mining',
    e3: 'The miners don’t stop. Keep holding.',
    p9: 'New blocks, but no new lock. After the last lock, work decides again.',
    p10: 'The Sentries are back. A single lock covers every block before it at once.',

    p11: 'Their signatures hold today. A future machine, the **quantum** computer, could fake them.',
    p11x: 'A signature hides a calculation that’s easy one way and nearly impossible the other way. A large quantum computer would take a shortcut. None exists yet. But a chain has to last a long time, so the work starts early.',
    o5: 'Tap tomorrow’s lock',
    l4: 'In integration',
    p12: 'So a lock signed with **fingerprints**, like the ones on blocks, is being prepared. That attack doesn’t work on it.',

    m3: 'The Sentries are in place, around Core. Behind their lock, nothing moves anymore.',
    m4: 'This row can pay, and never erase. To run applications, it takes another one.',

    q: 'Two of the four lighthouses break down. What happens?',
    q1: 'Blocks keep coming, without new locks',
    q2: 'The chain stops',
    q3: 'The old locks pop open',
    why: 'A new lock takes three lighthouses. The old locks hold, and the miners keep going.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1'], ['integration', '_w2']];
