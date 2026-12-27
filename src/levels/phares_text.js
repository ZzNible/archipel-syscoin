// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Les Phares',
    _teach: 'Poser un verrou, pour que le tricheur ne passe plus.',
    _question: 'Qui peut rendre un paiement définitif ?',
    _answer: 'Les Sentries. Leur verrou protège un bloc, et tout ce qu’il y a dessous.',

    _points: ['Trois phares sur quatre posent le verrou.', 'Une branche plus lourde ne passe plus dessous.', 'Si les Sentries se taisent, les blocs continuent, sans nouveau verrou.'],
    _next: 'Notre paiement d’entraînement est à l’abri. Mais Syscoin, que sait-il faire d’autre ?',
    _w1: 'Les Sentries verrouillent déjà la chaîne aujourd’hui.',
    _w2: '« En intégration » veut dire : pas encore en service. C’est le cas du verrou fait d’empreintes, sans date.',

    p1: 'Cette lanterne est un **Sentry** : un nœud de garde. Son propriétaire doit mettre 100 000 SYS de côté.',
    p2: 'Les Sentries ne fabriquent pas les blocs : ils les signent. Un phare réunit 400 Sentries.',
    o1: 'Garde le doigt sur le phare',
    l1: '{n} sur 400',
    e1: 'Pas encore 240 signatures. Garde le doigt appuyé.',
    p3: '240 Sentries signent le même bloc : c’est assez, ce phare dit oui. Il faudra trois phares sur quatre.',

    o2: 'Allume deux autres phares',
    l2: 'Verrou',
    p4: 'Trois phares, et le **verrou** se ferme. Son nom technique : [[chainlock|ChainLock]].',
    p5: 'Tout ce qui est dessous est verrouillé aussi. Et regarde : notre perle est là.',

    p6: 'Revoilà le tricheur, avec sa branche plus lourde. Essaie de l’accrocher sous le verrou.',
    o3: 'Accroche la branche rouge sous le verrou',
    l3: 'Le tricheur',
    e2: 'Vise le petit anneau blanc, juste sous notre perle.',
    p7: 'Refusée, même plus lourde. Les nœuds respectent le verrou avant de comparer le travail.',

    p8: 'Une tempête ! Les Sentries ne répondent plus. Les mineurs, eux, continuent.',
    o4: 'Garde le doigt appuyé pour miner',
    e3: 'Les mineurs ne s’arrêtent pas. Garde le doigt appuyé.',
    p9: 'Des blocs, mais aucun nouveau verrou. Au-dessus du dernier verrou, le travail décide à nouveau.',
    p10: 'Les Sentries sont de retour. Un seul verrou protège d’un coup tout ce qui est dessous.',

    p11: 'Un futur ordinateur, dit quantique, pourrait imiter ces signatures. Aucun ne le peut encore.',
    o5: 'Touche le verrou de demain',
    l4: 'En intégration',
    p12: 'On prépare donc un verrou signé autrement, avec des **empreintes**. Il résiste à cette attaque.',

    q: 'Deux phares sur quatre tombent en panne. Que se passe-t-il ?',
    q1: 'Les blocs continuent, sans nouveau verrou',
    q2: 'La chaîne s’arrête',
    q3: 'Les anciens verrous s’ouvrent',
    why: 'Il faut trois phares pour un nouveau verrou. Les anciens tiennent bon, et les mineurs continuent.',
  },
  en: {
    _name: 'The Lighthouses',
    _teach: 'Set a lock, so the cheater can’t get through anymore.',
    _question: 'Who can make a payment final?',
    _answer: 'The Sentries. Their lock protects a block and everything below it.',

    _points: ['Three lighthouses out of four set the lock.', 'A heavier branch can’t get in below it anymore.', 'If the Sentries go quiet, blocks keep coming, without new locks.'],
    _next: 'Our practice payment is safe. But what else can Syscoin do?',
    _w1: 'The Sentries already lock the chain today.',
    _w2: '“In integration” means not live yet. The lock made of fingerprints is at that stage, with no date.',

    p1: 'This lantern is a **Sentry**: a node on guard duty. Its owner has to set aside 100,000 SYS.',
    p2: 'Sentries don’t make the blocks, they sign them. One lighthouse gathers 400 Sentries.',
    o1: 'Press and hold the lighthouse',
    l1: '{n} of 400',
    e1: 'Not 240 signatures yet. Keep holding.',
    p3: 'That’s 240 signatures on one block: this lighthouse agrees. We need three lighthouses out of four.',

    o2: 'Light two more lighthouses',
    l2: 'Lock',
    p4: 'Three lighthouses, and the **lock** closes. Its technical name is [[chainlock|ChainLock]].',
    p5: 'Everything below it is locked too. And look: our pearl is right there.',

    p6: 'The cheater is back, with that heavier branch. Try to hook it on below the lock.',
    o3: 'Hook the red branch on below the lock',
    l3: 'The cheater',
    e2: 'Aim for the small white ring, right below our pearl.',
    p7: 'Refused, even though it’s heavier. Nodes obey the lock before they compare work.',

    p8: 'A storm! The Sentries have gone quiet. The miners keep going.',
    o4: 'Press and hold to keep mining',
    e3: 'The miners don’t stop. Keep holding.',
    p9: 'New blocks, but no new lock. Above the last lock, work decides again.',
    p10: 'The Sentries are back. A single lock covers everything below it at once.',

    p11: 'A future machine, the quantum computer, could fake these signatures. None can do it yet.',
    o5: 'Tap tomorrow’s lock',
    l4: 'In integration',
    p12: 'So a lock signed another way, with **fingerprints**, is being prepared. That attack doesn’t work on it.',

    q: 'Two of the four lighthouses break down. What happens?',
    q1: 'Blocks keep coming, without new locks',
    q2: 'The chain stops',
    q3: 'The old locks pop open',
    why: 'A new lock takes three lighthouses. The old locks hold, and the miners keep going.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1'], ['integration', '_w2']];
