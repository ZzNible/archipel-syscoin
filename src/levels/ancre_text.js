// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'L’Ancre',
    _teach: 'Donner à Syscoin un repère dans Bitcoin, et douter au bon moment.',
    _question: 'Comment Syscoin peut-il regarder Bitcoin ?',
    _answer: 'Grâce à un repère vérifié par les Sentries. Dans le doute, ils gardent l’ancien.',

    _points: ['Le mineur propose un bloc Bitcoin comme repère.', 'Chaque Sentry vérifie avec son propre nœud Bitcoin.', 'Au moindre doute, l’ancien repère reste.'],
    _next: 'Il manque une chose au vrai paiement : qui a le droit de signer ?',
    _w1: 'Le repère Bitcoin n’est actif sur aucun réseau public.',

    m1: 'Moi, c’est Maren. Quelqu’un paie Astra en bitcoins. Un contrat sur Syscoin peut-il le savoir ?',
    m2: 'Pas tout seul : il ne voit que sa propre chaîne. Et Bitcoin, tout en bas, n’envoie de message à personne.',
    m2x: 'Pourquoi ne pas demander à un site web ? Il faudrait lui faire confiance, et un site peut se tromper ou mentir. L’idée ici est différente : Syscoin garderait lui-même la trace d’un bloc Bitcoin déjà vérifié, et tout contrat pourrait la lire.',

    a1: 'Il lui faut donc un **repère** : un bloc Bitcoin vérifié, sur lequel s’appuyer.',
    a2: 'Le mineur en propose un : il grave l’empreinte d’un bloc orange sur son bloc bleu. Lequel est-ce ?',
    o1: 'Jette l’ancre sur la même empreinte',
    e1: 'L’ancre glisse : ce n’est pas la même empreinte. Compare encore les deux.',
    a3: 'Elle tient. Ce repère, proposé par le mineur, s’appelle [[btcprev|BTCPREV]].',

    a4: 'Un mineur peut mentir. Chaque Sentry vérifie donc, avec son propre nœud Bitcoin.',
    a5: 'À toi de jouer au Sentry. Le bloc proposé est dans la chaîne Bitcoin, après l’ancien repère.',
    o2: 'Vote : avancer le repère, ou garder l’ancien ?',
    l1: 'Avancer',
    l2: 'Garder',
    e2: 'La prudence, c’est bien. Mais ici, tout est clair : le repère peut avancer.',
    a6: 'Assez de Sentries sont d’accord. Le repère vérifié s’appelle [[btcc|BTCC]].',

    a7: 'Aïe, Bitcoin se sépare en deux, comme aux Fourches. Le nouveau bloc tiendra-t-il ?',
    o3: 'Vote encore : avancer, ou garder ?',
    l3: 'Avancer',
    l4: 'Garder',
    e3: 'Trop tôt : ce bloc peut encore être abandonné. Garde plutôt l’ancien repère.',
    a8: 'Dans le doute, l’ancien repère reste. Et Syscoin continue.',
    a8x: 'Un repère trop pressé pourrait montrer un bloc que Bitcoin va abandonner. Un contrat croirait alors à un paiement disparu. Un repère un peu ancien, lui, reste vrai. Voilà pourquoi, au moindre doute, on ne bouge pas.',

    m3: 'Sur la maquette, une nouvelle chaîne descend vers un bloc orange déjà ancien. C’est le repère.',
    m3x: 'Le repère ne prouve pas un paiement à lui seul. Le contrat devrait encore vérifier que ce paiement est dans un bloc relié au repère, et décider combien de blocs attendre. Le repère lui donne un point de départ sûr.',
    m4: 'Elle est en pointillés, car elle n’est pas encore en service. C’est en intégration, sans date.',

    q: 'Le nœud Bitcoin d’un Sentry ne répond plus. Que vote-t-il ?',
    q1: 'Avancer, pour ne faire attendre personne',
    q2: 'Garder, puisqu’il ne voit plus Bitcoin',
    q3: 'Au hasard, ça ira bien',
    why: 'Sans voir Bitcoin, il ne peut rien vérifier. Garder l’ancien repère reste le choix prudent.',
  },
  en: {
    _name: 'The Anchor',
    _teach: 'Give Syscoin a landmark in Bitcoin, and doubt at the right moment.',
    _question: 'How can Syscoin keep an eye on Bitcoin?',
    _answer: 'Through a landmark checked by the Sentries. When in doubt, they keep the old one.',

    _points: ['The miner puts forward a Bitcoin block as a landmark.', 'Each Sentry checks with its own Bitcoin node.', 'At the slightest doubt, the old landmark stays.'],
    _next: 'The real payment needs one more thing: who is allowed to sign?',
    _w1: 'The Bitcoin landmark is not active on any public network.',

    m1: 'I’m Maren. Someone pays Astra in bitcoin. Can a contract on Syscoin know about it?',
    m2: 'Not on its own: it only sees its own chain. And Bitcoin, way down there, sends messages to nobody.',
    m2x: 'Why not ask a website? You’d have to trust it, and a website can be wrong or lie. The idea here is different: Syscoin itself would keep track of a Bitcoin block that has been checked, and any contract could read it.',

    a1: 'So it needs a **landmark**: a Bitcoin block that has been checked, something to lean on.',
    a2: 'The miner suggests one, by putting an orange block’s fingerprint on the blue block. Which one is it?',
    o1: 'Drop the anchor on the matching fingerprint',
    e1: 'The anchor slips: that’s not the same fingerprint. Compare the two again.',
    a3: 'It holds. This landmark, put forward by the miner, is called [[btcprev|BTCPREV]].',

    a4: 'A miner can lie. So every Sentry checks, with its own Bitcoin node.',
    a5: 'Your turn to be a Sentry. The proposed block is in the Bitcoin chain, after the old landmark.',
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
    a8x: 'A landmark in too much of a hurry could point to a block that Bitcoin is about to abandon. A contract would then believe in a payment that’s gone. A slightly older landmark is still true. That’s why, at the slightest doubt, nothing moves.',

    m3: 'On the model, a new chain runs down to an orange block that is already old. That’s the landmark.',
    m3x: 'The landmark doesn’t prove a payment by itself. The contract would still have to check that the payment is in a block tied to the landmark, and decide how many blocks to wait. The landmark gives it a safe place to start.',
    m4: 'It’s dotted, because it isn’t live yet. It’s in integration, with no date.',

    q: 'A Sentry’s Bitcoin node stops answering. How does it vote?',
    q1: 'Advance, so nobody has to wait',
    q2: 'Keep, since it can’t see Bitcoin anymore',
    q3: 'At random, it’ll be fine',
    why: 'If it can’t see Bitcoin, it can’t check anything. Keeping the old landmark is the safe choice.',
  },
};
/** where each thing runs today */
export const where = [['integration', '_w1']];
