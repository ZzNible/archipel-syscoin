// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'L’Ancre',
    _teach: 'Poser un repère dans Bitcoin, et douter au bon moment.',
    _question: 'Comment Syscoin peut-il regarder Bitcoin ?',
    _answer: 'Grâce à un repère vérifié par les Sentries. Dans le doute, ils gardent l’ancien.',

    _points: ['Le mineur propose un bloc Bitcoin comme repère.', 'Chaque Sentry vérifie avec son propre nœud Bitcoin.', 'Au moindre doute, l’ancien repère reste.'],
    _next: 'Il manque une chose au vrai paiement : qui a le droit de signer ?',
    _w1: 'Le repère Bitcoin n’est actif sur aucun réseau public.',

    a1: 'Pour vérifier un paiement en bitcoins, il faut un **repère** chez Bitcoin. Ici, c’est un bloc orange.',
    a2: 'À la Forge, notre empreinte allait chez Bitcoin. Ici, le mineur grave celle d’un bloc orange sur le nôtre.',
    o1: 'Jette l’ancre sur la même empreinte',
    e1: 'L’ancre glisse : ce n’est pas le même dessin. Compare encore les deux.',
    a3: 'Elle tient. Ce repère, proposé par le mineur, s’appelle [[btcprev|BTCPREV]].',

    a4: 'Un mineur peut mentir. Chaque Sentry vérifie donc, avec son propre nœud Bitcoin.',
    a5: 'À toi de jouer au Sentry. Le bloc proposé est dans la chaîne Bitcoin, au-dessus de l’ancien repère.',
    o2: 'Vote : avancer le repère, ou garder l’ancien ?',
    l1: 'Avancer',
    l2: 'Garder',
    e2: 'La prudence, c’est bien. Mais ici, tout est clair : le repère peut avancer.',
    a6: 'Assez de Sentries sont d’accord. Le repère vérifié s’appelle [[btcc|BTCC]].',

    a7: 'Aïe, Bitcoin se sépare en deux, comme aux Fourches. Le nouveau bloc tiendra-t-il ?',
    o3: 'Vote encore : avancer, ou garder ?',
    l3: 'Avancer',
    l4: 'Garder',
    e3: 'Trop tôt : ce bloc peut encore être abandonné. Garde plutôt l’ancien repère.',
    a8: 'Dans le doute, l’ancien repère reste. Et Syscoin continue.',
    a9: 'Ce repère aiderait un contrat à vérifier un paiement en bitcoins. Mais rien n’est encore en service.',

    q: 'Le nœud Bitcoin d’un Sentry ne répond plus. Que vote-t-il ?',
    q1: 'Avancer, pour ne faire attendre personne',
    q2: 'Garder, puisqu’il ne voit plus Bitcoin',
    q3: 'Au hasard, ça ira bien',
    why: 'Sans voir Bitcoin, il ne peut rien vérifier. Garder l’ancien repère reste le choix prudent.',
  },
  en: {
    _name: 'The Anchor',
    _teach: 'Set a landmark in Bitcoin, and doubt at the right moment.',
    _question: 'How can Syscoin keep an eye on Bitcoin?',
    _answer: 'Through a landmark checked by the Sentries. When in doubt, they keep the old one.',

    _points: ['The miner puts forward a Bitcoin block as a landmark.', 'Each Sentry checks with its own Bitcoin node.', 'At the slightest doubt, the old landmark stays.'],
    _next: 'The real payment needs one more thing: who is allowed to sign?',
    _w1: 'The Bitcoin landmark is not active on any public network.',

    a1: 'To check a payment in bitcoin, you first need a **landmark** in Bitcoin. Here, it’s an orange block.',
    a2: 'At the Forge, our fingerprint went to Bitcoin. Here, the miner puts an orange block’s on our block.',
    o1: 'Drop the anchor on the matching fingerprint',
    e1: 'The anchor slips: that’s not the same pattern. Compare the two again.',
    a3: 'It holds. This landmark, put forward by the miner, is called [[btcprev|BTCPREV]].',

    a4: 'A miner can lie. So every Sentry checks, with its own Bitcoin node.',
    a5: 'Your turn to be a Sentry. The proposed block is in the Bitcoin chain, above the old landmark.',
    o2: 'Vote: advance, or keep the old landmark?',
    l1: 'Advance',
    l2: 'Keep',
    e2: 'Caution never hurts. But everything is clear here: the landmark can advance.',
    a6: 'Enough Sentries agree. The checked landmark is called [[btcc|BTCC]].',

    a7: 'Uh-oh, Bitcoin splits in two, just like at the Forks. Will the new block last?',
    o3: 'Vote again: advance, or keep?',
    l3: 'Advance',
    l4: 'Keep',
    e3: 'Too soon: that block could still be abandoned. Better keep the old landmark.',
    a8: 'When in doubt, the old landmark stays. And Syscoin carries on.',
    a9: 'This landmark would help a contract check a payment in bitcoin. But none of this is live yet.',

    q: 'A Sentry’s Bitcoin node stops answering. How does it vote?',
    q1: 'Advance, so nobody has to wait',
    q2: 'Keep, since it can’t see Bitcoin anymore',
    q3: 'At random, it’ll be fine',
    why: 'If it can’t see Bitcoin, it can’t check anything. Keeping the old landmark is the safe choice.',
  },
};
/** where each thing runs today */
export const where = [['integration', '_w1']];
