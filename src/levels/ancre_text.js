// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'L’Ancre',
    _teach: 'Donner à Syscoin un repère dans Bitcoin, et douter au bon moment.',
    _question: 'Comment Syscoin peut-il garder un œil sur Bitcoin ?',
    _answer: 'Grâce à un repère vérifié par les Sentries. Dans le doute, ils gardent l’ancien.',

    _points: ['Le mineur propose un bloc Bitcoin comme repère.', 'Chaque Sentry vérifie avec son propre nœud Bitcoin.', 'Au moindre doute, l’ancien repère reste.'],
    _next: 'Avant le vrai paiement, une question : qui a le droit de signer ?',
    _w1: 'Le repère Bitcoin n’est actif sur aucun réseau public.',

    m1: 'Moi, c’est Maren. Quelqu’un donne des bitcoins pour le télescope. Le contrat de la cagnotte peut-il le savoir ?',
    d1: 'Le contrat',
    d2: 'Le don',
    m2: 'Pas tout seul : il ne voit que sa propre chaîne. Et Bitcoin, tout en bas, n’envoie de message à personne.',
    m2b: 'À la Forge, Syscoin glissait son empreinte dans Bitcoin. Ici, c’est l’inverse : Syscoin regarde Bitcoin.',
    m2x: 'Pourquoi ne pas demander à un site web ? Il faudrait lui faire confiance, et un site peut se tromper ou mentir. Ici, pas besoin de site : Syscoin garderait lui-même la trace d’un bloc Bitcoin déjà vérifié. Tous les contrats pourraient la lire.',

    a1: 'Syscoin a donc besoin d’un **repère** : un bloc Bitcoin vérifié, sur lequel s’appuyer.',
    a2: 'Le mineur en propose un : il grave l’empreinte d’un bloc orange sur son bloc bleu. Quel bloc orange est-ce ?',
    o1: 'Glisse l’ancre sur la même empreinte',
    e1: 'L’ancre dérape : ce n’est pas la même empreinte. Compare encore les deux dessins.',
    a3: 'Elle tient. Mais pour l’instant, ce n’est que la [[btcprev|proposition du mineur]].',
    l5: 'Proposé : BTCPREV',

    a4: 'Un mineur peut mentir, et un faux repère tromperait les contrats. Chaque Sentry vérifie donc avec son propre nœud Bitcoin.',
    a5: 'À toi de jouer au Sentry. Un repère existait déjà, plus ancien. Le bloc proposé vient après, sur la même chaîne.',
    o2: 'Vote : avancer le repère, ou garder l’ancien ?',
    l1: 'Avancer',
    l2: 'Garder',
    e2: 'La prudence, c’est bien. Mais ici, tout est clair : le repère peut avancer.',
    a6: 'Assez de Sentries sont d’accord. Le [[btcc|repère vérifié]] avance jusqu’à ce bloc.',
    l6: 'Vérifié : BTCC',

    a7: 'Aïe, Bitcoin se sépare en deux, comme aux Fourches. Le nouveau bloc tiendra-t-il ?',
    o3: 'Vote encore : avancer, ou garder ?',
    l3: 'Avancer',
    l4: 'Garder',
    e3: 'Trop tôt : ce bloc peut encore être abandonné. Garde plutôt l’ancien repère.',
    a8: 'Dans le doute, l’ancien repère reste. Et Syscoin continue.',
    a8x: 'Un repère trop pressé pourrait montrer un bloc que Bitcoin va abandonner. Un contrat croirait alors à un paiement disparu. Un repère un peu ancien, lui, reste vrai. Voilà pourquoi, au moindre doute, on ne bouge pas.',
    a9: 'Et le don en bitcoins ? À partir de ce repère, le contrat pourrait vérifier qu’il est bien arrivé.',
    a9x: 'Le repère ne prouve pas un paiement à lui seul. Le contrat devrait encore vérifier que ce paiement est dans un bloc relié au repère, et décider combien de blocs attendre. Le repère lui donne un point de départ déjà vérifié.',

    m3: 'Sur la maquette, un nouveau lien descend de Core vers un bloc orange déjà ancien. Ce bloc, c’est le repère.',
    m4: 'Ce lien est en pointillés, car il n’est pas encore en service. Il est en intégration, sans date fixée.',

    q: 'Le nœud Bitcoin d’un Sentry ne répond plus. Que doit voter ce Sentry ?',
    q1: 'Avancer, pour ne faire attendre personne',
    q2: 'Garder, puisqu’il ne voit plus Bitcoin',
    q3: 'Au hasard, ça ira bien',
    why: 'Sans voir Bitcoin, il ne peut rien vérifier. Garder l’ancien repère reste le choix prudent.',
  },
  en: {
    _name: 'The Anchor',
    _teach: 'Give Syscoin a landmark in Bitcoin, and know when to doubt it.',
    _question: 'How can Syscoin keep an eye on Bitcoin?',
    _answer: 'Through a landmark checked by the Sentries. When in doubt, they keep the old one.',

    _points: ['The miner proposes a Bitcoin block as a landmark.', 'Each Sentry checks with its own Bitcoin node.', 'At the slightest doubt, the old landmark stays.'],
    _next: 'One question before the real payment: who is allowed to sign?',
    _w1: 'The Bitcoin landmark is not active on any public network.',

    m1: 'I’m Maren. Someone gives bitcoin for the telescope. Can the fundraiser’s contract know about it?',
    d1: 'The contract',
    d2: 'The gift',
    m2: 'Not on its own: it only sees its own chain. And Bitcoin, way down there, doesn’t send messages to anyone.',
    m2b: 'At the Forge, Syscoin slipped its fingerprint into Bitcoin. Here it’s the reverse: Syscoin looks at Bitcoin.',
    m2x: 'Why not ask a website? You’d have to trust it, and a website can be wrong or lie. The idea here is different: Syscoin itself would keep a record of a Bitcoin block that has been checked. Any contract could read it.',

    a1: 'So Syscoin needs a **landmark**: a checked Bitcoin block it can rely on.',
    a2: 'The miner proposes one by putting an orange block’s fingerprint on the blue block. Which orange block is it?',
    o1: 'Slide the anchor onto the matching fingerprint',
    e1: 'The anchor slips: that’s not the same fingerprint. Compare the two again.',
    a3: 'It holds. But for now, it’s only the [[btcprev|miner’s proposal]].',
    l5: 'Proposed: BTCPREV',

    a4: 'A miner can lie, and a false landmark would fool the contracts. So every Sentry checks with its own Bitcoin node.',
    a5: 'Your turn to be a Sentry. There was already an older landmark. The proposed block comes after it, on the same chain.',
    o2: 'Vote: advance the landmark, or keep it?',
    l1: 'Advance',
    l2: 'Keep',
    e2: 'Caution never hurts. But everything is clear here: the landmark can advance.',
    a6: 'Enough Sentries agree. The [[btcc|checked landmark]] moves up to that block.',
    l6: 'Checked: BTCC',

    a7: 'Uh-oh, Bitcoin splits in two, just like at the Forks. Will the new block last?',
    o3: 'Vote again: advance, or keep?',
    l3: 'Advance',
    l4: 'Keep',
    e3: 'Too soon: that block could still be abandoned. Better keep the old landmark.',
    a8: 'When in doubt, the old landmark stays. And Syscoin keeps going.',
    a8x: 'A landmark chosen too quickly could point to a block that Bitcoin is about to abandon. A contract would then count on a payment that’s gone. A slightly older landmark still holds. That’s why, at the slightest doubt, nothing moves.',
    a9: 'And that bitcoin gift? Starting from this landmark, the contract could check that it really arrived.',
    a9x: 'The landmark doesn’t prove a payment by itself. The contract would still have to check that the payment is in a block linked to the landmark. It would also have to decide how many blocks to wait. The landmark gives it a starting point that has been checked.',

    m3: 'On the model, a new link drops from Core to an older orange block. That block is the landmark.',
    m4: 'This link is dotted because it isn’t live yet. It’s still being prepared, with no date set.',

    q: 'A Sentry’s Bitcoin node stops answering. How should the Sentry vote?',
    q1: 'Advance, so nobody has to wait',
    q2: 'Keep, since it can’t see Bitcoin anymore',
    q3: 'At random, it’ll be fine',
    why: 'If it can’t see Bitcoin, it can’t check anything. Keeping the old landmark is the safe choice.',
  },
};
/** where each thing runs today */
export const where = [['integration', '_w1']];
