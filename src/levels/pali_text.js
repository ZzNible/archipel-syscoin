// What is said on this island, in the order in which it is said.
export const text = {
  fr: {
    _name: 'Le Jardin de Pali',
    _teach: 'Garder sa clé, poser des limites, lire avant de signer.',
    _question: 'Qui a le droit de signer ?',
    _answer: 'La personne qui détient la clé privée. Garde la tienne pour toi, et lis avant de signer.',

    _points: ['La clé privée signe, la clé publique sert à vérifier.', 'Un contrat peut refuser ce qui dépasse ta limite.', 'En préparation : une serrure qui change à chaque paiement.'],
    _next: 'Tout est prêt pour le vrai paiement. Astra t’attend.',
    _w1: 'Pali garde ta clé et signe tes paiements aujourd’hui.',
    _w2: 'Le compte Frame est en intégration. Pali ne le propose pas encore au public.',

    k1: 'Voici [[pali|Pali]], le portefeuille officiel de Syscoin. Il garde ta **clé privée** et signe sans la montrer.',
    o1: 'Mets la clé dans la serrure',
    l1: 'Clé privée',
    l2: 'Clé publique',
    e1: 'Elle ne sort pas d’ici : seule la signature voyage.',
    k2: 'Signé. Ta **clé publique** apparaît : elle sert à vérifier ta signature, jamais à signer.',

    k3: 'Et l’ordinateur quantique ? Un jour, il pourrait retrouver ta clé privée à partir de ta clé publique.',
    k4: 'Aucun n’en est encore capable, alors faisons semblant avec ce cristal. Quelle serrure ouvre-t-il ?',
    o2: 'Essaie le cristal sur une serrure',
    l3: 'A déjà signé',
    l4: 'Jamais servi',
    e2: 'Celle-ci n’a jamais signé : il n’y a rien à lire dessus. Essaie l’autre.',
    k5: 'Celle qui a déjà signé : sa clé publique est visible. Voilà le point faible.',

    k6: 'On prépare un autre compte, le **compte Frame**. En haut, l’adresse où l’on te paie. Regarde-le payer.',
    o3: 'Touche ce qui vient de changer',
    l5: 'Ton adresse',
    e3: 'L’adresse est restée la même. Regarde plutôt la serrure.',
    k7: 'Même adresse, nouvelle serrure à chaque paiement. Faite d’empreintes, elle résiste au cristal.',

    k8: 'Un assistant logiciel peut payer pour toi. Une page web menteuse lui réclame 120 au lieu de 80.',
    k9: 'Heureusement, un contrat sur NEVM applique ta limite : jamais plus de 100 par paiement.',
    o4: 'Pousse les deux demandes vers la porte',
    l6: 'Limite : 100',
    k10: '120 ne passe pas, 80 passe. Un contrat ne se laisse pas raconter d’histoires.',

    k11: 'Reste le meilleur réflexe : lire avant de signer. Deux demandes t’attendent.',
    o5: 'Signe la bonne demande',
    l7: '80 SYS pour Bob',
    l8: '80 SYS pour l’observatoire',
    e4: 'Le bon montant, mais pas le bon nom. Lis bien jusqu’au bout.',
    k12: '80 SYS, pour l’observatoire. Tu as signé ça, et rien d’autre.',

    q: 'Qui pourrait signer à ta place ?',
    q1: 'Quiconque connaît ton adresse',
    q2: 'Quiconque a ta clé privée',
    q3: 'Quiconque voit ta clé publique',
    why: 'Aujourd’hui, l’adresse et la clé publique peuvent se montrer. La clé privée signe : garde-la pour toi.',
  },
  en: {
    _name: 'Pali’s Garden',
    _teach: 'Guard your key, set limits, read before you sign.',
    _question: 'Who is allowed to sign?',
    _answer: 'Whoever holds the private key. Keep yours to yourself, and read before you sign.',

    _points: ['The private key signs; the public key is for checking.', 'A contract can refuse anything over your limit.', 'In the works: a padlock that changes with every payment.'],
    _next: 'Everything is ready for the real payment. Astra is waiting for you.',
    _w1: 'Pali keeps your key and signs your payments today.',
    _w2: 'The Frame account is in integration. Pali doesn’t offer it to the public yet.',

    k1: 'This is [[pali|Pali]], Syscoin’s official wallet. It keeps your **private key** and signs without showing it.',
    o1: 'Put the key in the padlock',
    l1: 'Private key',
    l2: 'Public key',
    e1: 'It stays in here: only the signature travels.',
    k2: 'Signed. Your **public key** shows up: it can check your signature, but it can’t sign.',

    k3: 'And that quantum computer? One day, it might work out your private key from your public one.',
    k4: 'None can do it yet, so let’s pretend, with this crystal. Which padlock does it open?',
    o2: 'Try the crystal on a padlock',
    l3: 'Has signed',
    l4: 'Never used',
    e2: 'This one has never signed: there’s nothing on it to read. Try the other one.',
    k5: 'The one that has already signed: its public key is showing. That’s the weak spot.',

    k6: 'A new account called **Frame** is in the works. At the top, the address where you get paid. Watch it pay.',
    o3: 'Tap what just changed',
    l5: 'Your address',
    e3: 'The address stayed the same. Look at the padlock instead.',
    k7: 'Same address, new padlock for every payment. It’s made of fingerprints, so the crystal fails.',

    k8: 'An assistant app can pay on your behalf. A lying web page asks it for 120 instead of 80.',
    k9: 'Luckily, a contract on NEVM enforces your limit: never more than 100 per payment.',
    o4: 'Push both requests toward the gate',
    l6: 'Limit: 100',
    k10: '120 won’t fit, 80 goes through. You can’t sweet-talk a contract.',

    k11: 'One last habit, the best one: read before you sign. Two requests are waiting.',
    o5: 'Sign the right request',
    l7: '80 SYS for Bob',
    l8: '80 SYS for the observatory',
    e4: 'Right amount, wrong name. Read all the way to the end.',
    k12: '80 SYS, for the observatory. That’s what you signed, and nothing else.',

    q: 'Who could sign in your place?',
    q1: 'Anyone who knows your address',
    q2: 'Anyone who has your private key',
    q3: 'Anyone who sees your public key',
    why: 'Today, your address and public key can be shown. The private key signs: keep it to yourself.',
  },
};
/** where each thing runs today */
export const where = [['mainnet', '_w1'], ['integration', '_w2']];
